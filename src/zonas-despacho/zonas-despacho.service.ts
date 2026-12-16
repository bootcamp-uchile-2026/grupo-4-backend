import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Not, Repository } from 'typeorm';
import { normalizarTexto } from '../common/utils/texto.util';
import { CreateZonaDespachoDto } from './dto/create-zona-despacho.dto';
import { UpdateZonaDespachoDto } from './dto/update-zona-despacho.dto';
import { ZonaDespachoQueryDto } from './dto/zona-despacho-query.dto';
import { ZonaDespachoResponseDto } from './dto/zona-despacho-response.dto';
import { ZonaDespacho } from './entities/zona-despacho.entity';

@Injectable()
export class ZonasDespachoService {
  constructor(
    @InjectRepository(ZonaDespacho)
    private readonly repo: Repository<ZonaDespacho>,
  ) {}

  private aResponse(z: ZonaDespacho): ZonaDespachoResponseDto {
    return {
      id: z.id,
      nombre: z.nombre,
      comunas: z.comunas ?? [],
      activa: z.activa,
    };
  }

  private async buscar(id: number): Promise<ZonaDespacho> {
    const zona = await this.repo.findOneBy({ id });
    if (!zona) throw new NotFoundException('Zona de despacho no encontrada.');
    return zona;
  }

  /** Una comuna solo puede pertenecer a una zona activa. */
  private async validarComunasLibres(
    comunas: string[] | undefined,
    excluirId?: number,
  ): Promise<void> {
    if (!comunas?.length) return;
    const activas = await this.repo.find({
      where: excluirId
        ? { activa: true, id: Not(excluirId) }
        : { activa: true },
    });
    for (const comuna of comunas) {
      const clave = normalizarTexto(comuna);
      const duena = activas.find((z) =>
        (z.comunas ?? []).some((c) => normalizarTexto(c) === clave),
      );
      if (duena) {
        throw new ConflictException(
          `La comuna "${comuna}" ya pertenece a la zona "${duena.nombre}".`,
        );
      }
    }
  }

  async create(dto: CreateZonaDespachoDto): Promise<ZonaDespachoResponseDto> {
    if (await this.repo.existsBy({ nombre: dto.nombre }))
      throw new ConflictException(
        'Ya existe una zona de despacho con ese nombre.',
      );
    const activa = dto.activa ?? true;
    if (activa) await this.validarComunasLibres(dto.comunas);
    const zona = await this.repo.save(
      this.repo.create({
        nombre: dto.nombre,
        comunas: dto.comunas ?? null,
        activa,
      }),
    );
    return this.aResponse(zona);
  }

  async findAll(q: ZonaDespachoQueryDto): Promise<ZonaDespachoResponseDto[]> {
    const zonas = await this.repo.find({
      where: q.activa === undefined ? {} : { activa: q.activa },
      order: { id: 'ASC' },
    });
    return zonas.map((z) => this.aResponse(z));
  }

  async findOne(id: number): Promise<ZonaDespachoResponseDto> {
    return this.aResponse(await this.buscar(id));
  }

  async update(
    id: number,
    dto: UpdateZonaDespachoDto,
  ): Promise<ZonaDespachoResponseDto> {
    const zona = await this.buscar(id);

    if (dto.nombre !== undefined && dto.nombre !== zona.nombre) {
      if (await this.repo.existsBy({ nombre: dto.nombre, id: Not(id) }))
        throw new ConflictException(
          'Ya existe una zona de despacho con ese nombre.',
        );
      zona.nombre = dto.nombre;
    }
    if (dto.comunas !== undefined) zona.comunas = dto.comunas;
    if (dto.activa !== undefined) zona.activa = dto.activa;

    if (zona.activa) await this.validarComunasLibres(zona.comunas ?? [], id);
    return this.aResponse(await this.repo.save(zona));
  }

  /**
   * Deshabilita la zona (no se borra: los despachos históricos la referencian).
   */
  async remove(id: number): Promise<ZonaDespachoResponseDto> {
    const zona = await this.buscar(id);
    zona.activa = false;
    return this.aResponse(await this.repo.save(zona));
  }

  /**
   * Resuelve la zona activa que cubre una comuna (sin distinguir tildes ni
   * mayúsculas). Devuelve null si ninguna la cubre.
   */
  async resolverPorComuna(
    comuna: string | null | undefined,
    manager?: EntityManager,
  ): Promise<ZonaDespacho | null> {
    if (!comuna?.trim()) return null;
    const repo = manager ? manager.getRepository(ZonaDespacho) : this.repo;
    const clave = normalizarTexto(comuna);
    const zonas = await repo.find({
      where: { activa: true },
      order: { id: 'ASC' },
    });
    return (
      zonas.find((z) =>
        (z.comunas ?? []).some((c) => normalizarTexto(c) === clave),
      ) ?? null
    );
  }
}
