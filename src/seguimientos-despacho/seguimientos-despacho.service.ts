import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { Actor } from '../common/decorators/actor.decorator';
import { DespachosService } from '../despachos/despachos.service';
import { Despacho } from '../despachos/entities/despacho.entity';
import { EstadoDespacho } from '../despachos/enums/estado-despacho.enum';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { CreateSeguimientoDespachoDto } from './dto/create-seguimiento-despacho.dto';
import { SeguimientoDespachoQueryDto } from './dto/seguimiento-despacho-query.dto';
import { SeguimientoDespachoResponseDto } from './dto/seguimiento-despacho-response.dto';
import { UpdateSeguimientoDespachoDto } from './dto/update-seguimiento-despacho.dto';
import { SeguimientoDespacho } from './entities/seguimiento-despacho.entity';
import { EstadoSeguimiento } from './enums/estado-seguimiento.enum';

/** Estado del despacho que implica cada avance (null = no lo cambia). */
const DESPACHO_SEGUN_SEGUIMIENTO: Record<
  EstadoSeguimiento,
  EstadoDespacho | null
> = {
  [EstadoSeguimiento.EN_PREPARACION]: EstadoDespacho.EN_PREPARACION,
  [EstadoSeguimiento.DESPACHADO]: EstadoDespacho.EN_CAMINO,
  [EstadoSeguimiento.EN_TRANSITO]: EstadoDespacho.EN_CAMINO,
  [EstadoSeguimiento.EN_REPARTO]: EstadoDespacho.EN_CAMINO,
  [EstadoSeguimiento.ENTREGADO]: EstadoDespacho.ENTREGADO,
  [EstadoSeguimiento.ENTREGA_FALLIDA]: null,
};

@Injectable()
export class SeguimientosDespachoService {
  constructor(
    @InjectRepository(SeguimientoDespacho)
    private readonly repo: Repository<SeguimientoDespacho>,
    private readonly dataSource: DataSource,
    private readonly despachos: DespachosService,
  ) {}

  private aResponse(s: SeguimientoDespacho): SeguimientoDespachoResponseDto {
    return {
      id: s.id,
      despachoId: s.despacho_id,
      estado: s.estado,
      descripcion: s.detalle ?? '',
      fecha: s.fecha,
    };
  }

  private async buscar(id: number, actor: Actor): Promise<SeguimientoDespacho> {
    const seguimiento = await this.repo.findOneBy({ id });
    if (!seguimiento) throw new NotFoundException('Seguimiento no encontrado.');
    try {
      await this.despachos.buscarAccesible(seguimiento.despacho_id, actor);
    } catch {
      throw new NotFoundException('Seguimiento no encontrado.');
    }
    return seguimiento;
  }

  /** Registra un avance y lleva el despacho (y su pedido) al estado que implica. */
  async create(
    dto: CreateSeguimientoDespachoDto,
    actor: Actor,
  ): Promise<SeguimientoDespachoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const despacho = await this.despachos.buscarAccesible(
        dto.despachoId,
        actor,
        manager,
      );
      if (
        despacho.estado === EstadoDespacho.CANCELADO ||
        despacho.estado === EstadoDespacho.ENTREGADO
      )
        throw new ConflictException(
          `No se pueden registrar avances en un despacho ${despacho.estado === EstadoDespacho.ENTREGADO ? 'entregado' : 'cancelado'}.`,
        );

      const objetivo = DESPACHO_SEGUN_SEGUIMIENTO[dto.estado];
      // Primero se valida que el despacho pueda avanzar; si no, no se registra.
      if (objetivo)
        await this.despachos.avanzarEstado(
          manager,
          despacho,
          objetivo,
          actor.id,
        );

      const repo = manager.getRepository(SeguimientoDespacho);
      const guardado = await repo.save(
        repo.create({
          despacho_id: despacho.id,
          estado: dto.estado,
          detalle: dto.descripcion.trim(),
        }),
      );
      return this.aResponse(await repo.findOneByOrFail({ id: guardado.id }));
    });
  }

  async findAll(
    query: SeguimientoDespachoQueryDto,
    actor: Actor,
  ): Promise<SeguimientoDespachoResponseDto[]> {
    if (query.despachoId !== undefined)
      await this.despachos.buscarAccesible(query.despachoId, actor);

    const qb = this.repo
      .createQueryBuilder('s')
      .innerJoin(Despacho, 'd', 'd.id = s.despacho_id')
      .innerJoin(Pedido, 'p', 'p.id = d.pedido_id')
      .orderBy('s.fecha', 'ASC')
      .addOrderBy('s.id', 'ASC');
    if (!actor.esAdmin) qb.andWhere('p.usuario_id = :uid', { uid: actor.id });
    if (query.despachoId !== undefined)
      qb.andWhere('s.despacho_id = :despachoId', {
        despachoId: query.despachoId,
      });
    return (await qb.getMany()).map((s) => this.aResponse(s));
  }

  async findOne(
    id: number,
    actor: Actor,
  ): Promise<SeguimientoDespachoResponseDto> {
    return this.aResponse(await this.buscar(id, actor));
  }

  async update(
    id: number,
    dto: UpdateSeguimientoDespachoDto,
    actor: Actor,
  ): Promise<SeguimientoDespachoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const seguimiento = await manager.findOneBy(SeguimientoDespacho, { id });
      if (!seguimiento)
        throw new NotFoundException('Seguimiento no encontrado.');
      const despacho = await this.despachos.buscarAccesible(
        seguimiento.despacho_id,
        actor,
        manager,
      );

      if (dto.estado !== undefined && dto.estado !== seguimiento.estado) {
        const objetivo = DESPACHO_SEGUN_SEGUIMIENTO[dto.estado];
        if (objetivo)
          await this.despachos.avanzarEstado(
            manager,
            despacho,
            objetivo,
            actor.id,
          );
        seguimiento.estado = dto.estado;
      }
      if (dto.descripcion !== undefined)
        seguimiento.detalle = dto.descripcion.trim();
      return this.aResponse(await manager.save(seguimiento));
    });
  }

  async remove(id: number, actor: Actor): Promise<void> {
    await this.repo.remove(await this.buscar(id, actor));
  }
}
