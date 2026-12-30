import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import type { Actor } from 'src/common/decorators/actor.decorator';
import {
  formatearFechaLarga,
  sumarDiasHabiles,
} from 'src/common/utils/fecha.util';
import { Despacho } from '../despachos/entities/despacho.entity';
import { Direccion } from '../direcciones/entities/direccion.entity';
import { MetodosEntrega } from '../metodos-entrega/entities/metodos-entrega.entity';
import { TipoEntrega } from '../metodos-entrega/enum/tipos-entrega.enum';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { buscarPedidoAccesible } from 'src/pedidos/pedido-acceso.helper';
import { ConfirmacionCompraResponseDto } from './dto/confirmacion-compra-response.dto';

@Injectable()
export class ConfirmacionCompraService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
    private readonly dataSource: DataSource,
  ) {}

  /** Confirmación de un pedido ya pagado. Solo el dueño o un ADMIN. */
  async obtener(
    pedidoId: number,
    actor: Actor,
  ): Promise<ConfirmacionCompraResponseDto> {
    const pedido = await buscarPedidoAccesible(this.pedidos, pedidoId, actor);
    if (pedido.estado === 'PENDING')
      throw new ConflictException('El pedido aún no está confirmado.');
    if (pedido.estado === 'CANCELLED')
      throw new ConflictException('El pedido fue cancelado.');
    return this.construir(this.dataSource.manager, pedido);
  }

  /** Arma la confirmación de un pedido (se usa también al cerrar el checkout). */
  async construir(
    manager: EntityManager,
    pedido: Pedido,
  ): Promise<ConfirmacionCompraResponseDto> {
    const [direccion, despacho, metodo] = await Promise.all([
      manager.findOneBy(Direccion, { id: pedido.direccion_id }),
      manager.findOneBy(Despacho, { pedido_id: pedido.id }),
      pedido.metodo_entrega_id
        ? manager.findOneBy(MetodosEntrega, { id: pedido.metodo_entrega_id })
        : Promise.resolve(null),
    ]);

    const fecha =
      despacho?.fecha_estimada_entrega ??
      (metodo
        ? sumarDiasHabiles(pedido.creado_en, metodo.dias_estimados_max)
        : null);
    const textoFecha = fecha
      ? formatearFechaLarga(String(fecha))
      : 'Por confirmar';

    return {
      numeroPedido: pedido.id,
      descuentoDespacho: Number(pedido.descuento_despacho),
      mensaje: '¡Gracias por tu compra!',
      detalleEmail: 'Puedes consultar el detalle en tu historial de pedidos.',
      entregaEstimada:
        metodo?.tipo === TipoEntrega.RETIRO_EN_TIENDA && fecha
          ? `Retiro en tienda desde el ${textoFecha}`
          : textoFecha,
      direccion: direccion
        ? `${direccion.calle} ${direccion.numero}${direccion.depto ? ` depto. ${direccion.depto}` : ''}, ${direccion.comuna}`
        : '',
      codigoSeguimiento: despacho?.codigo_seguimiento ?? null,
      acciones: ['Ver mi pedido', 'Volver al inicio'],
    };
  }
}
