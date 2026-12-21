import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Not, Repository } from 'typeorm';
import type { Actor } from 'src/common/decorators/actor.decorator';
import { Despacho } from '../despachos/entities/despacho.entity';
import { EstadoDespacho } from '../despachos/enums/estado-despacho.enum';
import { MetodosEntrega } from '../metodos-entrega/entities/metodos-entrega.entity';
import { TipoEntrega } from '../metodos-entrega/enum/tipos-entrega.enum';
import { Pago } from '../pedidos/entities/pago.entity';
import { PedidoItem } from '../pedidos/entities/pedido-item.entity';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { EstadoPago } from '../pedidos/enums/estado-pago.enum';
import {
  ESTADO_PEDIDO_A_DB,
  ESTADOS_CANCELABLES_POR_CLIENTE,
  EstadoPedido,
  estadoDesdeDb,
  SECUENCIA_PEDIDO,
  TRANSICIONES_PEDIDO,
} from '../pedidos/enums/estado-pedido.enum';
import { buscarPedidoAccesible } from 'src/pedidos/pedido-acceso.helper';
import { HistorialEstadoResponseDto } from './dto/historial-estado-pedido.dto';
import { EstadoPedidoResponseDto } from './dto/response-estado-pedido.dto';
import { ActualizarEstadoPedidoDto } from './dto/update-estado-pedido.dto';
import { HistorialEstadoPedido } from './entities/historial-estado-pedido.entity';

/** Quién y por qué cambia el estado de un pedido. */
export interface ContextoCambio {
  usuarioId: number | null;
  comentario?: string | null;
  /** false cuando el cambio nace del propio despacho (evita el eco). */
  sincronizarDespacho?: boolean;
}

/** Avance de un despacho según el estado del pedido (solo hacia adelante). */
const DESPACHO_SEGUN_PEDIDO: Partial<Record<EstadoPedido, EstadoDespacho>> = {
  [EstadoPedido.EN_PREPARACION]: EstadoDespacho.EN_PREPARACION,
  [EstadoPedido.EN_DESPACHO]: EstadoDespacho.EN_CAMINO,
  [EstadoPedido.ENTREGADO]: EstadoDespacho.ENTREGADO,
};

const ORDEN_DESPACHO: Record<string, number> = {
  [EstadoDespacho.PENDIENTE]: 0,
  [EstadoDespacho.EN_PREPARACION]: 1,
  [EstadoDespacho.EN_CAMINO]: 2,
  [EstadoDespacho.ENTREGADO]: 3,
};

@Injectable()
export class EstadoPedidosService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(HistorialEstadoPedido)
    private readonly historiales: Repository<HistorialEstadoPedido>,
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
  ) {}

  /** Estados a los que puede pasar un pedido desde `estado`. */
  transicionesPermitidas(
    estado: EstadoPedido,
    esRetiro = false,
  ): EstadoPedido[] {
    const base = TRANSICIONES_PEDIDO[estado];
    // El retiro en tienda no pasa por "En despacho".
    if (esRetiro && estado === EstadoPedido.EN_PREPARACION)
      return [...base, EstadoPedido.ENTREGADO];
    return base;
  }

  private async esRetiro(
    manager: EntityManager,
    pedido: Pedido,
  ): Promise<boolean> {
    if (!pedido.metodo_entrega_id) return false;
    const metodo = await manager
      .getRepository(MetodosEntrega)
      .findOneBy({ id: pedido.metodo_entrega_id });
    return metodo?.tipo === TipoEntrega.RETIRO_EN_TIENDA;
  }

  // ------------------------------------------------------------ consultas

  async obtenerEstado(
    pedidoId: number,
    actor: Actor,
  ): Promise<EstadoPedidoResponseDto> {
    const pedido = await buscarPedidoAccesible(this.pedidos, pedidoId, actor);
    return this.aEstadoResponse(this.dataSource.manager, pedido);
  }

  private async aEstadoResponse(
    manager: EntityManager,
    pedido: Pedido,
  ): Promise<EstadoPedidoResponseDto> {
    const estado = estadoDesdeDb(pedido.estado);
    return {
      pedidoId: pedido.id,
      estado,
      transicionesPermitidas: this.transicionesPermitidas(
        estado,
        await this.esRetiro(manager, pedido),
      ),
    };
  }

  async historial(
    pedidoId: number,
    actor: Actor,
  ): Promise<HistorialEstadoResponseDto[]> {
    await buscarPedidoAccesible(this.pedidos, pedidoId, actor);
    const filas = await this.historiales.find({
      where: { pedido_id: pedidoId },
      order: { id: 'ASC' },
    });
    return filas.map((f) => ({
      estadoAnterior: f.estado_anterior
        ? estadoDesdeDb(f.estado_anterior)
        : null,
      estadoNuevo: estadoDesdeDb(f.estado),
      usuarioId: f.usuario_id ?? null,
      comentario: f.comentario ?? null,
      fecha: f.fecha,
    }));
  }

  // ----------------------------------------------------------- operaciones

  /** Cambio manual de estado (ADMIN), respetando las transiciones válidas. */
  async cambiarEstado(
    pedidoId: number,
    dto: ActualizarEstadoPedidoDto,
    actor: Actor,
  ): Promise<EstadoPedidoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const pedido = await buscarPedidoAccesible(manager, pedidoId, actor, {
        bloquear: true,
      });
      await this.aplicarCambio(manager, pedido, dto.estado, {
        usuarioId: actor.id,
        comentario: dto.comentario ?? null,
      });
      return this.aEstadoResponse(manager, pedido);
    });
  }

  /** Cancela un pedido: el dueño (Pendiente/Confirmado) o un ADMIN. */
  async cancelar(
    pedidoId: number,
    actor: Actor,
  ): Promise<EstadoPedidoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const pedido = await buscarPedidoAccesible(manager, pedidoId, actor, {
        bloquear: true,
      });
      const actual = estadoDesdeDb(pedido.estado);

      if (!actor.esAdmin && !ESTADOS_CANCELABLES_POR_CLIENTE.includes(actual))
        throw new ConflictException(
          `No puedes cancelar un pedido en estado "${actual}". Contacta a la tienda.`,
        );

      await this.aplicarCambio(manager, pedido, EstadoPedido.CANCELADO, {
        usuarioId: actor.id,
        comentario: actor.esAdmin
          ? 'Cancelado por un administrador'
          : 'Cancelado por el cliente',
      });
      return this.aEstadoResponse(manager, pedido);
    });
  }

  // ------------------------------------------- uso interno (transaccional)

  /** Registro inicial del historial al crear un pedido. */
  async registrarCreacion(
    manager: EntityManager,
    pedidoId: number,
    usuarioId: number | null,
  ): Promise<void> {
    await manager.insert(HistorialEstadoPedido, {
      pedido_id: pedidoId,
      estado_anterior: null,
      estado: ESTADO_PEDIDO_A_DB[EstadoPedido.PENDIENTE],
      usuario_id: usuarioId,
      comentario: 'Pedido creado',
    });
  }

  /**
   * Cambia el estado de un pedido ya bloqueado (FOR UPDATE) validando la
   * transición, y aplica los efectos: historial, reposición de stock y
   * reembolso al cancelar, y avance del despacho asociado.
   */
  async aplicarCambio(
    manager: EntityManager,
    pedido: Pedido,
    nuevo: EstadoPedido,
    contexto: ContextoCambio,
  ): Promise<void> {
    const actual = estadoDesdeDb(pedido.estado);
    const permitidas = this.transicionesPermitidas(
      actual,
      await this.esRetiro(manager, pedido),
    );
    if (!permitidas.includes(nuevo))
      throw new ConflictException(
        `No se puede cambiar el pedido de "${actual}" a "${nuevo}". ` +
          (permitidas.length
            ? `Transiciones permitidas: ${permitidas.join(', ')}.`
            : 'El pedido está en un estado final.'),
      );

    const anteriorDb = pedido.estado;
    pedido.estado = ESTADO_PEDIDO_A_DB[nuevo];
    await manager.update(Pedido, pedido.id, {
      estado: pedido.estado,
      ...(nuevo === EstadoPedido.CANCELADO ? { mes_beneficio: null } : {}),
    });
    await manager.insert(HistorialEstadoPedido, {
      pedido_id: pedido.id,
      estado_anterior: anteriorDb,
      estado: pedido.estado,
      usuario_id: contexto.usuarioId,
      comentario: contexto.comentario ?? null,
    });

    if (nuevo === EstadoPedido.CANCELADO) {
      await this.efectosDeCancelacion(manager, pedido.id);
    } else if (contexto.sincronizarDespacho !== false) {
      await this.avanzarDespacho(manager, pedido.id, nuevo);
    }
  }

  /**
   * Lleva el pedido hasta `objetivo` pasando por cada estado intermedio (con
   * su registro en el historial). No retrocede ni toca pedidos cancelados.
   */
  async avanzarA(
    manager: EntityManager,
    pedidoId: number,
    objetivo: EstadoPedido,
    contexto: ContextoCambio,
  ): Promise<void> {
    const pedido = await manager
      .getRepository(Pedido)
      .createQueryBuilder('p')
      .setLock('pessimistic_write')
      .where('p.id = :pedidoId', { pedidoId })
      .getOne();
    if (!pedido) throw new NotFoundException('Pedido no encontrado.');

    const desde = SECUENCIA_PEDIDO.indexOf(estadoDesdeDb(pedido.estado));
    const hasta = SECUENCIA_PEDIDO.indexOf(objetivo);
    if (desde < 0 || hasta <= desde) return;

    for (const siguiente of SECUENCIA_PEDIDO.slice(desde + 1, hasta + 1))
      await this.aplicarCambio(manager, pedido, siguiente, {
        ...contexto,
        sincronizarDespacho: false,
      });
  }

  private async efectosDeCancelacion(
    manager: EntityManager,
    pedidoId: number,
  ): Promise<void> {
    // Devuelve el stock, en orden de producto para no cruzar locks con checkout.
    const items = await manager.find(PedidoItem, {
      where: { pedido_id: pedidoId },
      order: { producto_id: 'ASC' },
    });
    for (const item of items)
      await manager.query(
        'UPDATE productos SET stock_cantidad = stock_cantidad + ? WHERE id = ?',
        [item.cantidad, item.producto_id],
      );

    // El pago aprobado queda pendiente de reembolso (no hay pasarela real).
    await manager.update(
      Pago,
      { pedido_id: pedidoId, estado: EstadoPago.APROBADO },
      { estado: EstadoPago.REEMBOLSO_PENDIENTE },
    );

    await manager.update(
      Despacho,
      {
        pedido_id: pedidoId,
        estado: Not(In([EstadoDespacho.ENTREGADO, EstadoDespacho.CANCELADO])),
      },
      { estado: EstadoDespacho.CANCELADO },
    );
  }

  private async avanzarDespacho(
    manager: EntityManager,
    pedidoId: number,
    estadoPedido: EstadoPedido,
  ): Promise<void> {
    const objetivo = DESPACHO_SEGUN_PEDIDO[estadoPedido];
    if (!objetivo) return;
    const despacho = await manager.findOneBy(Despacho, { pedido_id: pedidoId });
    if (!despacho) return;
    const actual = ORDEN_DESPACHO[despacho.estado];
    if (actual !== undefined && actual < ORDEN_DESPACHO[objetivo])
      await manager.update(Despacho, despacho.id, { estado: objetivo });
  }
}
