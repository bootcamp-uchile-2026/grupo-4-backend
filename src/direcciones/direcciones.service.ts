import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { SuscripcionUsuario } from '../suscripciones/entities/suscripcion-usuario.entity';
import { DataSource, EntityManager, Repository, In } from 'typeorm';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { CreateDireccionDto } from './dto/create-direccion.dto';
import { DireccionResponseDto } from './dto/direccion-response.dto';
import { UpdateDireccionDto } from './dto/update-direccion.dto';
import { Direccion } from './entities/direccion.entity';

/** Datos de una dirección que pueden escribirse (sin id ni propietario). */
export type DatosDireccion = Partial<
  Pick<
    Direccion,
    | 'alias'
    | 'nombre_receptor'
    | 'telefono'
    | 'calle'
    | 'numero'
    | 'comuna'
    | 'depto'
    | 'ciudad'
    | 'region'
    | 'instrucciones'
  >
>;

@Injectable()
export class DireccionesService {
  constructor(
    @InjectRepository(Direccion)
    private readonly repo: Repository<Direccion>,
    private readonly dataSource: DataSource,
  ) {}

  private aDatos(dto: UpdateDireccionDto): DatosDireccion {
    return {
      calle: dto.calle,
      numero: dto.numero,
      comuna: dto.comuna,
      region: dto.region,
      ciudad: dto.ciudad,
      depto: dto.depto,
      alias: dto.alias,
      nombre_receptor: dto.nombreReceptor,
      telefono: dto.telefono,
      instrucciones: dto.instrucciones,
    };
  }

  private aResponse(d: Direccion): DireccionResponseDto {
    return {
      id: d.id,
      calle: d.calle,
      numero: d.numero,
      comuna: d.comuna,
      ciudad: d.ciudad ?? null,
      depto: d.depto ?? null,
      alias: d.alias ?? null,
      nombreReceptor: d.nombre_receptor ?? null,
      telefono: d.telefono ?? null,
      instrucciones: d.instrucciones ?? null,
      region: d.region,
      esPredeterminado: d.es_predeterminada,
    };
  }

  // ---------------------------------------------------- operaciones de entidad

  private async listarEntidades(usuarioId: number): Promise<Direccion[]> {
    return this.repo.find({
      where: { usuario_id: usuarioId, activa: true },
      order: { es_predeterminada: 'DESC', id: 'ASC' },
    });
  }

  /** Dirección activa del usuario. 404 si no existe o es de otro usuario. */
  private async obtenerEntidad(
    usuarioId: number,
    id: number,
    manager?: EntityManager,
  ): Promise<Direccion> {
    const repo = manager ? manager.getRepository(Direccion) : this.repo;
    const direccion = await repo.findOneBy({
      id,
      usuario_id: usuarioId,
      activa: true,
    });
    if (!direccion) throw new NotFoundException('Dirección no encontrada.');
    return direccion;
  }

  private async quitarPredeterminada(
    manager: EntityManager,
    usuarioId: number,
    exceptoId?: number,
  ): Promise<void> {
    const qb = manager
      .createQueryBuilder()
      .update(Direccion)
      .set({ es_predeterminada: false })
      .where('usuario_id = :usuarioId AND es_predeterminada = true', {
        usuarioId,
      });
    if (exceptoId) qb.andWhere('id != :exceptoId', { exceptoId });
    await qb.execute();
  }

  private async crearEntidad(
    usuarioId: number,
    datos: DatosDireccion,
    esPredeterminada?: boolean,
  ): Promise<Direccion> {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Direccion);
      const existentes = await repo.countBy({
        usuario_id: usuarioId,
        activa: true,
      });
      // La primera dirección siempre es la predeterminada.
      const predeterminada = existentes === 0 || esPredeterminada === true;
      if (predeterminada) await this.quitarPredeterminada(manager, usuarioId);

      return repo.save(
        repo.create({
          ...datos,
          usuario_id: usuarioId,
          es_predeterminada: predeterminada,
          activa: true,
        }),
      );
    });
  }

  private async actualizarEntidad(
    usuarioId: number,
    id: number,
    datos: DatosDireccion,
    esPredeterminada?: boolean,
  ): Promise<Direccion> {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Direccion);
      const direccion = await this.obtenerEntidad(usuarioId, id, manager);

      if (esPredeterminada === false && direccion.es_predeterminada)
        throw new BadRequestException(
          'Debe existir una dirección predeterminada: marca otra como predeterminada en lugar de desmarcar esta.',
        );
      if (esPredeterminada === true && !direccion.es_predeterminada) {
        await this.quitarPredeterminada(manager, usuarioId, id);
        direccion.es_predeterminada = true;
      }

      Object.assign(
        direccion,
        Object.fromEntries(
          Object.entries(datos).filter(([, valor]) => valor !== undefined),
        ),
      );
      return repo.save(direccion);
    });
  }

  /**
   * Elimina la dirección. Si ya fue usada en pedidos no puede borrarse (clave
   * foránea): se archiva y deja de mostrarse.
   */
  private async eliminar(usuarioId: number, id: number): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Direccion);
      const direccion = await this.obtenerEntidad(usuarioId, id, manager);
      await repo.findOneOrFail({
        where: { id, usuario_id: usuarioId },
        lock: { mode: 'pessimistic_write' },
      });
      if (
        await manager.findOne(SuscripcionUsuario, {
          where: { direccion_id: id, estado: In(['ACTIVA', 'PAUSADA']) },
          lock: { mode: 'pessimistic_read' },
        })
      )
        throw new ConflictException(
          'Cambia primero los datos de tu suscripción vigente.',
        );
      const eraPredeterminada = direccion.es_predeterminada;

      const usada = await manager
        .getRepository(Pedido)
        .existsBy({ direccion_id: id });
      if (usada) {
        direccion.activa = false;
        direccion.es_predeterminada = false;
        await repo.save(direccion);
      } else {
        await repo.remove(direccion);
      }

      if (eraPredeterminada) {
        const reemplazo = await repo.findOne({
          where: { usuario_id: usuarioId, activa: true },
          order: { id: 'DESC' },
        });
        if (reemplazo) {
          reemplazo.es_predeterminada = true;
          await repo.save(reemplazo);
        }
      }
    });
  }

  // ------------------------------------------------------- API de direcciones

  async findAll(usuarioId: number): Promise<DireccionResponseDto[]> {
    return (await this.listarEntidades(usuarioId)).map((d) =>
      this.aResponse(d),
    );
  }

  async findOne(usuarioId: number, id: number): Promise<DireccionResponseDto> {
    return this.aResponse(await this.obtenerEntidad(usuarioId, id));
  }

  async create(
    usuarioId: number,
    dto: CreateDireccionDto,
  ): Promise<DireccionResponseDto> {
    return this.aResponse(
      await this.crearEntidad(
        usuarioId,
        this.aDatos(dto),
        dto.esPredeterminado,
      ),
    );
  }

  async update(
    usuarioId: number,
    id: number,
    dto: UpdateDireccionDto,
  ): Promise<DireccionResponseDto> {
    return this.aResponse(
      await this.actualizarEntidad(
        usuarioId,
        id,
        this.aDatos(dto),
        dto.esPredeterminado,
      ),
    );
  }

  async remove(usuarioId: number, id: number): Promise<void> {
    await this.eliminar(usuarioId, id);
  }
}
