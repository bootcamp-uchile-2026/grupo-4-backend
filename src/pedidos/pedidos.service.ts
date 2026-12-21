import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import type { Actor } from 'src/common/decorators/actor.decorator';
import {
  aCentavos,
  centavosADecimal,
  centavosAPesos,
  precioUnitarioVigenteCentavos,
} from 'src/common/utils/dinero.util';
import { hoyISO } from 'src/common/utils/fecha.util';
import { Direccion } from '../direcciones/entities/direccion.entity';
import { EstadoPedidosService } from '../estado-pedidos/estado-pedidos.service';
import {
  EvaluacionEntrega,
  MetodosEntregaService,
} from '../metodos-entrega/metodos-entrega.service';
import { SuscripcionUsuario } from '../suscripciones/entities/suscripcion-usuario.entity';
import { TipoEntrega } from '../metodos-entrega/enum/tipos-entrega.enum';
import { Producto } from '../productos/entities/producto.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import { PedidoItemResponseDto } from './dto/pedido-item-response.dto';
import { PedidoResponseDto } from './dto/pedido-response.dto';
import { PedidosQueryDto } from './dto/query-pedidos.dto';
import { PedidoItem } from './entities/pedido-item.entity';
import { Pedido } from './entities/pedido.entity';
import { ESTADO_PEDIDO_A_DB, estadoDesdeDb } from './enums/estado-pedido.enum';
import { buscarPedidoAccesible } from './pedido-acceso.helper';
import { problemaDisponibilidad } from './disponibilidad.helper';

/** Datos para crear un pedido dentro de una transacción. */
export interface EntradaPedido {
  usuarioId: number;
  direccion: Direccion;
  metodoEntregaId: number;
  items: { productoId: number; cantidad: number }[];
  /** Usuario que ejecuta la operación (cliente o ADMIN), para el historial. */
  creadoPorId: number;
  desdeCheckout?: boolean;
}

export interface PedidoCreado {
  pedido: Pedido;
  items: PedidoItem[];
  evaluacion: EvaluacionEntrega;
}

@Injectable()
export class PedidosService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
    @InjectRepository(PedidoItem)
    private readonly items: Repository<PedidoItem>,
    private readonly dataSource: DataSource,
    private readonly metodosEntrega: MetodosEntregaService,
    private readonly estados: EstadoPedidosService,
  ) {}

  // La consulta del resumen no reserva el beneficio. El checkout ya bloqueó
  // el carrito y vuelve a calcularlo dentro de la transacción de pago.
  async beneficioDespacho(
    manager: EntityManager,
    usuarioId: number,
    e: EvaluacionEntrega,
  ) {
    if (
      !e.disponible ||
      e.metodo.tipo !== TipoEntrega.DOMICILIO ||
      e.costoCentavos <= 0
    )
      return null;
    const hoy = hoyISO();
    const mes = hoy.slice(0, 7);
    const s = await manager.findOne(SuscripcionUsuario, {
      where: { usuario_id: usuarioId, estado: In(['ACTIVA', 'PAUSADA']) },
      relations: { rel_suscripcion: true },
      order: { id: 'DESC' },
      ...(manager.queryRunner?.isTransactionActive
        ? { lock: { mode: 'pessimistic_read' as const } }
        : {}),
    });
    if (
      !s ||
      hoyISO(s.fecha_inicio) > hoy ||
      (s.estado === 'PAUSADA' && (!s.pausa_hasta || s.pausa_hasta > hoy))
    )
      return null;
    const plan = s.rel_suscripcion;
    if (!plan.activa || !plan.tope_despacho_extra) return null;
    if (
      await manager.existsBy(Pedido, {
        usuario_id: usuarioId,
        mes_beneficio: mes,
      })
    )
      return null;
    return {
      mes,
      centavos: Math.min(e.costoCentavos, aCentavos(plan.tope_despacho_extra)),
    };
  }

  // -------------------------------------------------------------- mapeo

  aItemResponse(i: PedidoItem): PedidoItemResponseDto {
    return {
      id: i.id,
      productoId: i.producto_id,
      productoNombre: i.nombre_producto,
      precioUnitario: Number(i.precio_unitario),
      cantidad: i.cantidad,
      subtotal: Number(i.subtotal),
    };
  }

  aResponse(pedido: Pedido, items: PedidoItem[]): PedidoResponseDto {
    const subtotalCentavos = items.reduce(
      (suma, i) => suma + aCentavos(i.subtotal),
      0,
    );
    return {
      id: pedido.id,
      usuarioId: pedido.usuario_id,
      items: items.map((i) => this.aItemResponse(i)),
      totalItems: items.reduce((suma, i) => suma + i.cantidad, 0),
      subtotal: centavosAPesos(subtotalCentavos),
      costoEnvio: Number(pedido.costo_envio),
      descuentoDespacho: Number(pedido.descuento_despacho),
      totalPrice: Number(pedido.total),
      direccionId: pedido.direccion_id,
      metodoEntregaId: pedido.metodo_entrega_id ?? null,
      estado: estadoDesdeDb(pedido.estado),
      fechaCreacion: pedido.creado_en,
    };
  }

  /** Respuesta completa de un pedido ya persistido. */
  async obtenerRespuesta(
    pedidoId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<PedidoResponseDto> {
    const pedido = await manager.findOneBy(Pedido, { id: pedidoId });
    if (!pedido) throw new NotFoundException('Pedido no encontrado.');
    const items = await manager.find(PedidoItem, {
      where: { pedido_id: pedidoId },
      order: { id: 'ASC' },
    });
    return this.aResponse(pedido, items);
  }

  // ------------------------------------------------------------ consultas

  async findAll(
    actor: Actor,
    query: PedidosQueryDto,
  ): Promise<PedidoResponseDto[]> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Record<string, unknown> = {};
    if (!actor.esAdmin) where.usuario_id = actor.id;
    else if (query.usuarioId) where.usuario_id = query.usuarioId;
    if (query.estado) where.estado = ESTADO_PEDIDO_A_DB[query.estado];

    const pedidos = await this.pedidos.find({
      where,
      order: { id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    if (!pedidos.length) return [];

    const items = await this.items.find({
      where: { pedido_id: In(pedidos.map((p) => p.id)) },
      order: { id: 'ASC' },
    });
    return pedidos.map((p) =>
      this.aResponse(
        p,
        items.filter((i) => i.pedido_id === p.id),
      ),
    );
  }

  async findOne(id: number, actor: Actor): Promise<PedidoResponseDto> {
    const pedido = await buscarPedidoAccesible(this.pedidos, id, actor);
    const items = await this.items.find({
      where: { pedido_id: id },
      order: { id: 'ASC' },
    });
    return this.aResponse(pedido, items);
  }

  // ------------------------------------------------------------ creación

  /** Creación manual de un pedido (ADMIN): sin carrito y sin pago. */
  async create(dto: CreatePedidoDto, actor: Actor): Promise<PedidoResponseDto> {
    return this.dataSource.transaction('READ COMMITTED', async (manager) => {
      if (!(await manager.existsBy(Usuario, { id: dto.usuarioId })))
        throw new NotFoundException('Usuario no encontrado.');
      const direccion = await manager.findOneBy(Direccion, {
        id: dto.direccionId,
        usuario_id: dto.usuarioId,
        activa: true,
      });
      if (!direccion) throw new NotFoundException('Dirección no encontrada.');

      const { pedido } = await this.crearPedido(manager, {
        usuarioId: dto.usuarioId,
        direccion,
        metodoEntregaId: dto.metodoEntregaId,
        items: dto.items,
        creadoPorId: actor.id,
      });
      return this.obtenerRespuesta(pedido.id, manager);
    });
  }

  /**
   * Núcleo de la creación de pedidos. Debe ejecutarse dentro de una
   * transacción: bloquea los productos (FOR UPDATE, en orden de id para
   * evitar deadlocks), valida disponibilidad, fija precios, descuenta stock
   * y registra el estado inicial. Si algo falla, la transacción revierte todo.
   */
  async crearPedido(
    manager: EntityManager,
    entrada: EntradaPedido,
  ): Promise<PedidoCreado> {
    // Un mismo producto repetido se consolida en una sola línea.
    const cantidades = new Map<number, number>();
    for (const item of entrada.items)
      cantidades.set(
        item.productoId,
        (cantidades.get(item.productoId) ?? 0) + item.cantidad,
      );
    const ids = [...cantidades.keys()].sort((a, b) => a - b);

    const productos = await manager
      .getRepository(Producto)
      .createQueryBuilder('p')
      .setLock('pessimistic_write')
      .where('p.id IN (:...ids)', { ids })
      .orderBy('p.id', 'ASC')
      .getMany();

    const inexistentes = ids.filter(
      (id) => !productos.some((p) => p.id === id),
    );
    if (inexistentes.length)
      throw new NotFoundException(
        inexistentes.map((id) => `El producto ${id} no existe.`),
      );

    // Disponibilidad: se reportan todos los problemas juntos.
    const hoy = hoyISO();
    const problemas: string[] = [];
    for (const producto of productos) {
      const problema = problemaDisponibilidad(
        producto,
        cantidades.get(producto.id)!,
        hoy,
      );
      if (problema) problemas.push(problema);
    }
    if (problemas.length) throw new ConflictException(problemas);

    const lineas = productos.map((producto) => ({
      producto,
      cantidad: cantidades.get(producto.id)!,
    }));
    const evaluacion = await this.metodosEntrega.evaluarParaPedido(
      manager,
      entrada.metodoEntregaId,
      lineas,
      entrada.direccion.comuna,
    );

    const detalle = lineas.map(({ producto, cantidad }) => {
      const unitario = precioUnitarioVigenteCentavos(
        producto.precio,
        producto.descuento,
      );
      return { producto, cantidad, unitario, subtotal: unitario * cantidad };
    });
    const subtotal = detalle.reduce((suma, d) => suma + d.subtotal, 0);
    const beneficio = entrada.desdeCheckout
      ? await this.beneficioDespacho(manager, entrada.usuarioId, evaluacion)
      : null;
    const descuento = beneficio?.centavos ?? 0;
    const costoEnvio = evaluacion.costoCentavos - descuento;
    const total = subtotal + costoEnvio;

    const guardado = await manager.getRepository(Pedido).save(
      manager.getRepository(Pedido).create({
        usuario_id: entrada.usuarioId,
        direccion_id: entrada.direccion.id,
        metodo_entrega_id: entrada.metodoEntregaId,
        estado: 'PENDING',
        total: centavosADecimal(total),
        costo_envio: centavosADecimal(costoEnvio),
        descuento_despacho: centavosADecimal(descuento),
        mes_beneficio: beneficio?.mes ?? null,
      }),
    );

    const itemsCreados: PedidoItem[] = [];
    for (const d of detalle) {
      itemsCreados.push(
        await manager.getRepository(PedidoItem).save(
          manager.getRepository(PedidoItem).create({
            pedido_id: guardado.id,
            producto_id: d.producto.id,
            nombre_producto: d.producto.nombre.slice(0, 180),
            precio_unitario: centavosADecimal(d.unitario),
            cantidad: d.cantidad,
            subtotal: centavosADecimal(d.subtotal),
          }),
        ),
      );
      // Descuento atómico; la condición protege el invariante stock >= 0.
      const resultado: { affectedRows?: number } = await manager.query(
        'UPDATE productos SET stock_cantidad = stock_cantidad - ? WHERE id = ? AND stock_cantidad >= ?',
        [d.cantidad, d.producto.id, d.cantidad],
      );
      if (!resultado.affectedRows)
        throw new ConflictException(
          `"${d.producto.nombre}": stock insuficiente.`,
        );
    }

    await this.estados.registrarCreacion(
      manager,
      guardado.id,
      entrada.creadoPorId,
    );

    const pedido = await manager.findOneByOrFail(Pedido, { id: guardado.id });
    return { pedido, items: itemsCreados, evaluacion };
  }
}
