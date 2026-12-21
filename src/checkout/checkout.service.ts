import {
  BadRequestException,
  HttpException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { CarritoService } from '../carrito/carrito.service';
import { CartItem } from '../carrito/entities/cart-item.entity';
import type { Actor } from 'src/common/decorators/actor.decorator';
import {
  aCentavos,
  centavosADecimal,
  centavosAPesos,
  precioUnitarioVigenteCentavos,
} from 'src/common/utils/dinero.util';
import { ConfirmacionCompraService } from '../confirmacion-compra/confirmacion-compra.service';
import { DatosFacturacionService } from '../datos-facturacion/datos-facturacion.service';
import { DespachosService } from '../despachos/despachos.service';
import { Direccion } from '../direcciones/entities/direccion.entity';
import { EstadoPedidosService } from '../estado-pedidos/estado-pedidos.service';
import { MetodosPago } from '../metodos-pago/entities/metodos-pago.entity';
import { TipoEntrega } from '../metodos-entrega/enum/tipos-entrega.enum';
import { MetodosEntregaService } from '../metodos-entrega/metodos-entrega.service';
import { problemaDisponibilidad } from '../pedidos/disponibilidad.helper';
import { Pago } from '../pedidos/entities/pago.entity';
import { EstadoPago } from '../pedidos/enums/estado-pago.enum';
import { EstadoPedido } from '../pedidos/enums/estado-pedido.enum';
import { PedidosService } from '../pedidos/pedidos.service';
import {
  PasarelaSimuladaService,
  tarjetaVencida,
} from 'src/tarjetas/pasarela-simulada.service';
import {
  CheckoutResponseDto,
  ResumenCheckoutResponseDto,
} from './dto/checkout-response.dto';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { ResumenCheckoutDto } from './dto/resumen-checkout.dto';

@Injectable()
export class CheckoutService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly carritoService: CarritoService,
    private readonly pedidosService: PedidosService,
    private readonly estados: EstadoPedidosService,
    private readonly despachos: DespachosService,
    private readonly facturacion: DatosFacturacionService,
    private readonly metodosEntrega: MetodosEntregaService,
    private readonly pasarela: PasarelaSimuladaService,
    private readonly confirmacion: ConfirmacionCompraService,
  ) {}

  private async direccionDelUsuario(
    manager: EntityManager,
    usuarioId: number,
    direccionId: number,
  ): Promise<Direccion> {
    const direccion = await manager.findOneBy(Direccion, {
      id: direccionId,
      usuario_id: usuarioId,
      activa: true,
    });
    if (!direccion) throw new NotFoundException('Dirección no encontrada.');
    return direccion;
  }

  // ---------------------------------------------------------------- resumen

  /**
   * Previsualiza la compra sin modificar nada: valida el carrito y, si se
   * indica método de entrega, calcula envío y total. No reserva stock.
   */
  async resumen(
    dto: ResumenCheckoutDto,
    actor: Actor,
  ): Promise<ResumenCheckoutResponseDto> {
    const manager = this.dataSource.manager;
    const carrito = await this.carritoService.obtenerOCrear(actor.id, manager);
    const items = await manager.find(CartItem, {
      where: { carrito_id: carrito.id },
      relations: { rel_producto: true },
      order: { id: 'ASC' },
    });

    const lineas = items.map((i) => this.carritoService.aItemResponse(i));
    const problemas: string[] = [];
    if (!items.length) problemas.push('El carrito está vacío.');
    for (const item of items) {
      const problema = problemaDisponibilidad(item.rel_producto, item.cantidad);
      if (problema) problemas.push(problema);
    }
    const subtotalCentavos = items.reduce(
      (suma, i) =>
        suma +
        precioUnitarioVigenteCentavos(
          i.rel_producto.precio,
          i.rel_producto.descuento,
        ) *
          i.cantidad,
      0,
    );

    let metodoEntrega: ResumenCheckoutResponseDto['metodoEntrega'] = null;
    let costoCentavos: number | null = null;
    let descuento = 0;
    if (dto.metodoEntregaId !== undefined && items.length) {
      const direccion =
        dto.direccionId !== undefined
          ? await this.direccionDelUsuario(manager, actor.id, dto.direccionId)
          : null;
      const evaluacion = await this.metodosEntrega.evaluarMetodo(
        manager,
        dto.metodoEntregaId,
        items.map((i) => ({ producto: i.rel_producto, cantidad: i.cantidad })),
        direccion?.comuna,
      );
      metodoEntrega = this.metodosEntrega.aCotizado(evaluacion);
      if (!evaluacion.disponible)
        problemas.push(
          `El método de entrega "${evaluacion.metodo.nombre}" no está disponible: ${evaluacion.motivoNoDisponible}`,
        );
      else {
        const beneficio = await this.pedidosService.beneficioDespacho(
          manager,
          actor.id,
          evaluacion,
        );
        descuento = beneficio?.centavos ?? 0;
        costoCentavos = evaluacion.costoCentavos - descuento;
        if (beneficio) {
          metodoEntrega.costo = centavosAPesos(costoCentavos);
          metodoEntrega.gratis = costoCentavos === 0;
        }
      }
    }

    return {
      items: lineas,
      totalItems: lineas.reduce((suma, l) => suma + l.quantity, 0),
      subtotal: centavosAPesos(subtotalCentavos),
      metodoEntrega,
      descuentoDespacho: centavosAPesos(descuento),
      costoEnvio: costoCentavos === null ? null : centavosAPesos(costoCentavos),
      total:
        costoCentavos === null
          ? null
          : centavosAPesos(subtotalCentavos + costoCentavos),
      problemas,
      puedeConfirmar: problemas.length === 0 && costoCentavos !== null,
    };
  }

  // --------------------------------------------------------------- compra

  /**
   * Ejecuta la compra completa en UNA transacción: bloquea el carrito y los
   * productos, valida disponibilidad, crea el pedido y descuenta stock, cobra,
   * confirma, registra facturación y despacho, y vacía el carrito. Si cualquier
   * paso falla (stock, pago rechazado, etc.) no queda nada a medio hacer.
   */
  async create(
    dto: CreateCheckoutDto,
    actor: Actor,
  ): Promise<CheckoutResponseDto> {
    return this.dataSource.transaction('READ COMMITTED', async (manager) => {
      // 1. Carrito bloqueado: una segunda solicitud simultánea (doble clic)
      //    esperará y encontrará el carrito ya vacío.
      const carrito = await this.carritoService.obtenerBloqueado(
        actor.id,
        manager,
      );
      const itemsCarrito = await manager.find(CartItem, {
        where: { carrito_id: carrito.id },
        order: { id: 'ASC' },
      });
      if (!itemsCarrito.length)
        throw new BadRequestException('El carrito está vacío.');

      // 2. Dirección y método de pago deben ser del usuario.
      const direccion = await this.direccionDelUsuario(
        manager,
        actor.id,
        dto.direccionId,
      );
      const metodoPago = await manager.findOneBy(MetodosPago, {
        id: dto.metodoPagoId,
        usuario_id: actor.id,
        activo: true,
      });
      if (!metodoPago)
        throw new NotFoundException('Método de pago no encontrado.');
      if (
        tarjetaVencida(metodoPago.vencimiento_mes, metodoPago.vencimiento_anio)
      )
        throw new UnprocessableEntityException(
          'El método de pago seleccionado está vencido.',
        );

      // 3. Pedido: valida disponibilidad y envío, fija precios, descuenta stock.
      const { pedido, evaluacion } = await this.pedidosService.crearPedido(
        manager,
        {
          usuarioId: actor.id,
          direccion,
          metodoEntregaId: dto.metodoEntregaId,
          items: itemsCarrito.map((i) => ({
            productoId: i.producto_id,
            cantidad: i.cantidad,
          })),
          creadoPorId: actor.id,
          desdeCheckout: true,
        },
      );

      // 4. Cobro. Si se rechaza, la excepción revierte la transacción completa:
      //    no hay pedido ni descuento de stock y el carrito queda intacto.
      const autorizacion = this.pasarela.autorizar(metodoPago);
      if (!autorizacion.aprobado)
        throw new HttpException(
          {
            statusCode: 402,
            error: 'Payment Required',
            message: `Pago rechazado: ${autorizacion.motivo}`,
          },
          402,
        );
      const pago = await manager.getRepository(Pago).save(
        manager.getRepository(Pago).create({
          pedido_id: pedido.id,
          metodo_pago_id: metodoPago.id,
          monto: centavosADecimal(aCentavos(pedido.total)),
          estado: EstadoPago.APROBADO,
          referencia_externa: autorizacion.referencia,
        }),
      );

      // 5. Pedido confirmado (queda registrado en el historial).
      await this.estados.aplicarCambio(
        manager,
        pedido,
        EstadoPedido.CONFIRMADO,
        {
          usuarioId: actor.id,
          comentario: 'Pago aprobado',
        },
      );

      // 6. Facturación (opcional) y despacho (solo entrega a domicilio).
      if (dto.datosFacturacion)
        await this.facturacion.crearParaPedido(
          manager,
          pedido.id,
          dto.datosFacturacion,
        );
      if (evaluacion.metodo.tipo === TipoEntrega.DOMICILIO)
        await this.despachos.crearParaPedido(manager, {
          pedidoId: pedido.id,
          zonaId: evaluacion.zona?.id ?? null,
          diasMax: evaluacion.diasMax,
        });

      // 7. El carrito se vacía solo si todo lo anterior tuvo éxito.
      await manager.delete(CartItem, { carrito_id: carrito.id });

      return {
        pedido: await this.pedidosService.obtenerRespuesta(pedido.id, manager),
        pago: {
          id: pago.id,
          estado: pago.estado,
          monto: Number(pago.monto),
          referencia: pago.referencia_externa ?? null,
          metodoPagoId: metodoPago.id,
        },
        confirmacion: await this.confirmacion.construir(manager, pedido),
      };
    });
  }
}
