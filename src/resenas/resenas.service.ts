import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type FindOptionsWhere } from 'typeorm';
import { PedidoItem } from '../pedidos/entities/pedido-item.entity';
import { Producto } from '../productos/entities/producto.entity';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import type { JwtPayload } from '../autenticacion/guards/auth.guard';
import { Resena } from './entities/resena.entity';
import { CreateResenaDto } from './dto/create-resena.dto';
import { UpdateResenaDto } from './dto/update-resena.dto';
import { ResenaQueryDto } from './dto/resena-query.dto';
import { ResenaResponseDto } from './dto/resena-response.dto';

@Injectable()
export class ResenasService {
  constructor(
    @InjectRepository(Resena) private readonly resenas: Repository<Resena>,
    @InjectRepository(PedidoItem)
    private readonly items: Repository<PedidoItem>,
    @InjectRepository(Producto)
    private readonly productos: Repository<Producto>,
  ) {}

  private toResponse(resena: Resena): ResenaResponseDto {
    return {
      id: resena.id,
      clienteId: resena.usuario_id,
      clienteNombre: resena.rel_usuario.nombre,
      fechaCreacion: resena.fecha_creacion?.toISOString() ?? null,
      productoId: resena.producto_id,
      titulo: resena.titulo,
      detalle: resena.detalle ?? undefined,
      estrellas: resena.estrellas,
    };
  }

  private async buscar(id: number): Promise<Resena> {
    if (id < 1 || id > 4294967295)
      throw new BadRequestException('ID de reseña inválido.');
    const resena = await this.resenas.findOne({
      where: { id },
      relations: { rel_usuario: true },
      select: { rel_usuario: { id: true, nombre: true } },
    });
    if (!resena) throw new NotFoundException('Reseña no encontrada.');
    return resena;
  }

  async findAll(query: ResenaQueryDto): Promise<ResenaResponseDto[]> {
    const where: FindOptionsWhere<Resena> = {};
    if (query.productoId !== undefined) where.producto_id = query.productoId;
    if (query.clienteId !== undefined) where.usuario_id = query.clienteId;
    const filas = await this.resenas.find({
      where,
      relations: { rel_usuario: true },
      select: { rel_usuario: { id: true, nombre: true } },
      order: { id: 'DESC' },
    });
    return filas.map((resena) => this.toResponse(resena));
  }

  async findOne(id: number): Promise<ResenaResponseDto> {
    return this.toResponse(await this.buscar(id));
  }

  async create(
    dto: CreateResenaDto,
    clienteId: number,
  ): Promise<ResenaResponseDto> {
    if (
      !(await this.productos.existsBy({ id: dto.productoId, activo: true }))
    ) {
      throw new NotFoundException('Producto no encontrado.');
    }
    const entregado = await this.items.exists({
      where: {
        producto_id: dto.productoId,
        rel_pedido: { usuario_id: clienteId, estado: 'DELIVERED' },
      },
    });
    if (!entregado) {
      throw new ForbiddenException(
        'Solo puedes reseñar productos que hayas comprado y recibido.',
      );
    }
    const resena = this.resenas.create({
      usuario_id: clienteId,
      producto_id: dto.productoId,
      titulo: dto.titulo.trim(),
      detalle: dto.detalle?.trim() ?? null,
      estrellas: dto.estrellas,
    });
    try {
      const guardada = await this.resenas.save(resena);
      return this.findOne(guardada.id);
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException(
          'Ya escribiste una reseña para este producto.',
        );
      }
      throw error;
    }
  }

  async update(
    id: number,
    dto: UpdateResenaDto,
    clienteId: number,
  ): Promise<ResenaResponseDto> {
    const resena = await this.buscar(id);
    if (resena.usuario_id !== clienteId) {
      throw new ForbiddenException('Solo puedes editar tus propias reseñas.');
    }
    if (
      dto.titulo === undefined &&
      dto.detalle === undefined &&
      dto.estrellas === undefined
    ) {
      throw new BadRequestException(
        'Debes indicar al menos un campo para actualizar.',
      );
    }
    if (dto.titulo !== undefined) resena.titulo = dto.titulo.trim();
    if (dto.detalle !== undefined) resena.detalle = dto.detalle?.trim() ?? null;
    if (dto.estrellas !== undefined) resena.estrellas = dto.estrellas;
    return this.toResponse(await this.resenas.save(resena));
  }

  async remove(id: number, usuario: JwtPayload): Promise<void> {
    const resena = await this.buscar(id);
    if (
      usuario.role !== RolUsuario.ADMIN &&
      resena.usuario_id !== usuario.sub
    ) {
      throw new ForbiddenException('Solo puedes eliminar tus propias reseñas.');
    }
    await this.resenas.delete(id);
  }
}
