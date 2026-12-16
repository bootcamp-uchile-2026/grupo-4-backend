import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { DataSource, EntityManager, Repository } from 'typeorm';
import type { Actor } from '../common/decorators/actor.decorator';
import { sumarDiasHabiles } from '../common/utils/fecha.util';
import { EstadoPedidosService } from '../estado-pedidos/estado-pedidos.service';
import { MetodosEntrega } from '../metodos-entrega/entities/metodos-entrega.entity';
import { TipoEntrega } from '../metodos-entrega/enum/tipos-entrega.enum';
import { Direccion } from '../direcciones/entities/direccion.entity';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { EstadoPedido } from '../pedidos/enums/estado-pedido.enum';
import { buscarPedidoAccesible } from 'src/pedidos/pedido-acceso.helper';
import { SeguimientoDespacho } from '../seguimientos-despacho/entities/seguimiento-despacho.entity';
import { TiempoEntrega } from 'src/tiempos-entrega/entities/tiempo-entrega.entity';
import { ZonaDespacho } from '../zonas-despacho/entities/zona-despacho.entity';
import { ZonasDespachoService } from '../zonas-despacho/zonas-despacho.service';
import { CreateDespachoDto } from './dto/create-despacho.dto';
import { DespachoQueryDto } from './dto/despacho-query.dto';
import { DespachoResponseDto } from './dto/despacho-response.dto';
import { UpdateDespachoDto } from './dto/update-despacho.dto';
import { Despacho } from './entities/despacho.entity';
import { EstadoDespacho } from './enums/estado-despacho.enum';

const TRANSICIONES_DESPACHO: Record<EstadoDespacho, EstadoDespacho[]> = {
  [EstadoDespacho.PENDIENTE]: [
    EstadoDespacho.EN_PREPARACION,
    EstadoDespacho.CANCELADO,
  ],
  [EstadoDespacho.EN_PREPARACION]: [
    EstadoDespacho.EN_CAMINO,
    EstadoDespacho.CANCELADO,
  ],
  [EstadoDespacho.EN_CAMINO]: [EstadoDespacho.ENTREGADO],
  [EstadoDespacho.ENTREGADO]: [],
  [EstadoDespacho.CANCELADO]: [],
};

const ORDEN: Record<EstadoDespacho, number> = {
  [EstadoDespacho.PENDIENTE]: 0,
  [EstadoDespacho.EN_PREPARACION]: 1,
  [EstadoDespacho.EN_CAMINO]: 2,
  [EstadoDespacho.ENTREGADO]: 3,
  [EstadoDespacho.CANCELADO]: -1,
};

/** Estado del pedido que corresponde a cada avance del despacho. */
const PEDIDO_SEGUN_DESPACHO: Partial<Record<EstadoDespacho, EstadoPedido>> = {
  [EstadoDespacho.EN_PREPARACION]: EstadoPedido.EN_PREPARACION,
  [EstadoDespacho.EN_CAMINO]: EstadoPedido.EN_DESPACHO,
  [EstadoDespacho.ENTREGADO]: EstadoPedido.ENTREGADO,
};

@Injectable()
export class DespachosService {
  constructor(
    @InjectRepository(Despacho) private readonly repo: Repository<Despacho>,
    private readonly dataSource: DataSource,
    private readonly estados: EstadoPedidosService,
    private readonly zonas: ZonasDespachoService,
  ) {}

  private aResponse(d: Despacho): DespachoResponseDto {
    return {
      id: d.id,
      pedidoId: d.pedido_id,
      zonaId: d.zona_id ?? null,
      estado: d.estado,
      codigoSeguimiento: d.codigo_seguimiento ?? null,
      fechaEstimadaEntrega: d.fecha_estimada_entrega
        ? String(d.fecha_estimada_entrega).slice(0, 10)
        : null,
    };
  }

  /** Despacho visible para el actor (dueño del pedido o ADMIN). */
  async buscarAccesible(
    id: number,
    actor: Actor,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<Despacho> {
    const despacho = await manager.findOneBy(Despacho, { id });
    if (!despacho) throw new NotFoundException('Despacho no encontrado.');
    // Si el pedido no es del actor, se responde igual que si no existiera.
    try {
      await buscarPedidoAccesible(manager, despacho.pedido_id, actor);
    } catch {
      throw new NotFoundException('Despacho no encontrado.');
    }
    return despacho;
  }

  // ------------------------------------------------------------- creación

  /**
   * Crea el despacho de un pedido dentro de una transacción en curso.
   * `diasMax` define la fecha estimada de entrega (días hábiles).
   */
  async crearParaPedido(
    manager: EntityManager,
    datos: { pedidoId: number; zonaId: number | null; diasMax: number | null },
  ): Promise<Despacho> {
    const repo = manager.getRepository(Despacho);
    return repo.save(
      repo.create({
        pedido_id: datos.pedidoId,
        zona_id: datos.zonaId,
        estado: EstadoDespacho.PENDIENTE,
        codigo_seguimiento: `LS-${String(datos.pedidoId).padStart(6, '0')}-${randomBytes(3).toString('hex').toUpperCase()}`,
        fecha_estimada_entrega:
          datos.diasMax == null
            ? null
            : sumarDiasHabiles(new Date(), datos.diasMax),
      }),
    );
  }

  /** Creación manual (ADMIN) del despacho de un pedido existente. */
  async create(
    dto: CreateDespachoDto,
    actor: Actor,
  ): Promise<DespachoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const pedido = await buscarPedidoAccesible(manager, dto.pedidoId, actor, {
        bloquear: true,
      });
      if (pedido.estado === 'CANCELLED' || pedido.estado === 'DELIVERED')
        throw new ConflictException(
          'No se puede crear el despacho de un pedido cancelado o entregado.',
        );
      if (await manager.existsBy(Despacho, { pedido_id: pedido.id }))
        throw new ConflictException('El pedido ya tiene un despacho.');

      const metodo = pedido.metodo_entrega_id
        ? await manager.findOneBy(MetodosEntrega, {
            id: pedido.metodo_entrega_id,
          })
        : null;
      if (metodo?.tipo === TipoEntrega.RETIRO_EN_TIENDA)
        throw new ConflictException(
          'El pedido es de retiro en tienda: no requiere despacho.',
        );

      let zonaId: number | null = null;
      if (dto.zonaId !== undefined) {
        const zona = await manager.findOneBy(ZonaDespacho, { id: dto.zonaId });
        if (!zona || !zona.activa)
          throw new NotFoundException('Zona de despacho no encontrada.');
        zonaId = zona.id;
      } else {
        const direccion = await manager.findOneBy(Direccion, {
          id: pedido.direccion_id,
        });
        zonaId =
          (await this.zonas.resolverPorComuna(direccion?.comuna, manager))
            ?.id ?? null;
      }

      const tiempo = zonaId
        ? await manager.findOneBy(TiempoEntrega, { zona_id: zonaId })
        : null;
      const diasMax = tiempo?.dias_maximo ?? metodo?.dias_estimados_max ?? null;
      return this.aResponse(
        await this.crearParaPedido(manager, {
          pedidoId: pedido.id,
          zonaId,
          diasMax,
        }),
      );
    });
  }

  // ------------------------------------------------------------ consultas

  async findAll(
    q: DespachoQueryDto,
    actor: Actor,
  ): Promise<DespachoResponseDto[]> {
    const qb = this.repo
      .createQueryBuilder('d')
      .innerJoin(Pedido, 'p', 'p.id = d.pedido_id')
      .orderBy('d.id', 'ASC');
    if (!actor.esAdmin) qb.andWhere('p.usuario_id = :uid', { uid: actor.id });
    if (q.pedidoId !== undefined)
      qb.andWhere('d.pedido_id = :pedidoId', { pedidoId: q.pedidoId });
    if (q.estado !== undefined)
      qb.andWhere('d.estado = :estado', { estado: q.estado });
    return (await qb.getMany()).map((d) => this.aResponse(d));
  }

  async findOne(id: number, actor: Actor): Promise<DespachoResponseDto> {
    return this.aResponse(await this.buscarAccesible(id, actor));
  }

  // --------------------------------------------------------- actualización

  async update(
    id: number,
    dto: UpdateDespachoDto,
    actor: Actor,
  ): Promise<DespachoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const despacho = await this.buscarAccesible(id, actor, manager);

      if (dto.zonaId !== undefined) {
        const zona = await manager.findOneBy(ZonaDespacho, { id: dto.zonaId });
        if (!zona || !zona.activa)
          throw new NotFoundException('Zona de despacho no encontrada.');
        despacho.zona_id = zona.id;
        await manager.update(Despacho, id, { zona_id: zona.id });
      }

      if (dto.estado !== undefined && dto.estado !== despacho.estado) {
        const actual = despacho.estado;
        if (!TRANSICIONES_DESPACHO[actual]?.includes(dto.estado))
          throw new ConflictException(
            `No se puede cambiar el despacho de "${actual}" a "${dto.estado}".`,
          );
        if (dto.estado === EstadoDespacho.CANCELADO) {
          despacho.estado = dto.estado;
          await manager.update(Despacho, id, { estado: dto.estado });
        } else {
          await this.avanzarEstado(manager, despacho, dto.estado, actor.id);
        }
      }
      return this.aResponse(despacho);
    });
  }

  /**
   * Avanza el despacho a `objetivo` (solo hacia adelante) y lleva el pedido
   * al estado correspondiente. Lo usan la actualización manual y el registro
   * de seguimientos. Exige un pedido confirmado y no cancelado.
   */
  async avanzarEstado(
    manager: EntityManager,
    despacho: Despacho,
    objetivo: EstadoDespacho,
    actorId: number | null,
  ): Promise<void> {
    const actual = despacho.estado;
    if (ORDEN[objetivo] <= ORDEN[actual]) return;

    const pedido = await manager
      .getRepository(Pedido)
      .createQueryBuilder('p')
      .setLock('pessimistic_write')
      .where('p.id = :id', { id: despacho.pedido_id })
      .getOne();
    if (!pedido) throw new NotFoundException('Pedido no encontrado.');
    if (pedido.estado === 'PENDING')
      throw new ConflictException(
        'El pedido aún no está confirmado: el despacho no puede avanzar.',
      );
    if (pedido.estado === 'CANCELLED')
      throw new ConflictException(
        'El pedido está cancelado: el despacho no puede avanzar.',
      );

    despacho.estado = objetivo;
    await manager.update(Despacho, despacho.id, { estado: objetivo });

    const estadoPedido = PEDIDO_SEGUN_DESPACHO[objetivo];
    if (estadoPedido)
      await this.estados.avanzarA(manager, despacho.pedido_id, estadoPedido, {
        usuarioId: actorId,
        comentario: 'Actualizado por el seguimiento del despacho',
      });
  }

  async remove(id: number, actor: Actor): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const despacho = await this.buscarAccesible(id, actor, manager);
      if (
        despacho.estado !== EstadoDespacho.PENDIENTE &&
        despacho.estado !== EstadoDespacho.CANCELADO
      )
        throw new ConflictException(
          'Solo se pueden eliminar despachos Pendientes o Cancelados.',
        );
      if (await manager.existsBy(SeguimientoDespacho, { despacho_id: id }))
        throw new ConflictException(
          'El despacho tiene seguimientos registrados y no puede eliminarse.',
        );
      await manager.remove(despacho);
    });
  }
}
