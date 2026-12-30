import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { ZonaDespacho } from '../zonas-despacho/entities/zona-despacho.entity';
import { CreateTiempoEntregaDto } from './dto/create-tiempo-entrega.dto';
import { TiempoEntregaQueryDto } from './dto/tiempo-entrega-query.dto';
import { TiempoEntregaResponseDto } from './dto/tiempo-entrega-response.dto';
import { UpdateTiempoEntregaDto } from './dto/update-tiempo-entrega.dto';
import { TiempoEntrega } from './entities/tiempo-entrega.entity';

@Injectable()
export class TiemposEntregaService {
  constructor(
    @InjectRepository(TiempoEntrega)
    private readonly repo: Repository<TiempoEntrega>,
    @InjectRepository(ZonaDespacho)
    private readonly zonas: Repository<ZonaDespacho>,
  ) {}

  private aResponse(t: TiempoEntrega): TiempoEntregaResponseDto {
    return {
      id: t.id,
      zonaId: t.zona_id,
      diasMinimo: t.dias_minimo,
      diasMaximo: t.dias_maximo,
    };
  }

  private validarRango(min: number, max: number): void {
    if (max < min)
      throw new BadRequestException(
        'diasMaximo no puede ser menor que diasMinimo.',
      );
  }

  private async buscar(id: number): Promise<TiempoEntrega> {
    const tiempo = await this.repo.findOneBy({ id });
    if (!tiempo)
      throw new NotFoundException('Tiempo de entrega no encontrado.');
    return tiempo;
  }

  private async validarZona(zonaId: number, excluirId?: number) {
    if (!(await this.zonas.existsBy({ id: zonaId })))
      throw new NotFoundException('Zona de despacho no encontrada.');
    const existente = await this.repo.findOneBy({ zona_id: zonaId });
    if (existente && existente.id !== excluirId)
      throw new ConflictException('La zona ya tiene un tiempo de entrega.');
  }

  async create(dto: CreateTiempoEntregaDto): Promise<TiempoEntregaResponseDto> {
    this.validarRango(dto.diasMinimo, dto.diasMaximo);
    await this.validarZona(dto.zonaId);
    const tiempo = await this.repo.save(
      this.repo.create({
        zona_id: dto.zonaId,
        dias_minimo: dto.diasMinimo,
        dias_maximo: dto.diasMaximo,
      }),
    );
    return this.aResponse(tiempo);
  }

  async findAll(
    query: TiempoEntregaQueryDto,
  ): Promise<TiempoEntregaResponseDto[]> {
    const tiempos = await this.repo.find({
      where: query.zonaId === undefined ? {} : { zona_id: query.zonaId },
      order: { id: 'ASC' },
    });
    return tiempos.map((t) => this.aResponse(t));
  }

  async findOne(id: number): Promise<TiempoEntregaResponseDto> {
    return this.aResponse(await this.buscar(id));
  }

  async update(
    id: number,
    dto: UpdateTiempoEntregaDto,
  ): Promise<TiempoEntregaResponseDto> {
    const tiempo = await this.buscar(id);
    const zonaId = dto.zonaId ?? tiempo.zona_id;
    const min = dto.diasMinimo ?? tiempo.dias_minimo;
    const max = dto.diasMaximo ?? tiempo.dias_maximo;

    this.validarRango(min, max);
    if (zonaId !== tiempo.zona_id) await this.validarZona(zonaId, id);

    tiempo.zona_id = zonaId;
    tiempo.dias_minimo = min;
    tiempo.dias_maximo = max;
    return this.aResponse(await this.repo.save(tiempo));
  }

  async remove(id: number): Promise<void> {
    await this.repo.remove(await this.buscar(id));
  }

  /** Tiempo de entrega definido para una zona (null si no tiene). */
  async buscarPorZona(
    zonaId: number,
    manager?: EntityManager,
  ): Promise<TiempoEntrega | null> {
    const repo = manager ? manager.getRepository(TiempoEntrega) : this.repo;
    return repo.findOneBy({ zona_id: zonaId });
  }
}
