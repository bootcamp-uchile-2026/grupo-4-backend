import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Producto } from '../productos/entities/producto.entity';
import { Favorito } from './entities/favorito.entity';
import { FavoritoResponseDto } from './dto/favorito-response.dto';

@Injectable()
export class FavoritosService {
  constructor(
    @InjectRepository(Favorito)
    private readonly favoritos: Repository<Favorito>,
    @InjectRepository(Producto)
    private readonly productos: Repository<Producto>,
  ) {}

  async findAll(usuarioId: number): Promise<number[]> {
    const filas = await this.favoritos.find({
      select: { producto_id: true },
      where: { usuario_id: usuarioId, rel_producto: { activo: true } },
      order: { producto_id: 'ASC' },
    });
    return filas.map((fila) => fila.producto_id);
  }

  async add(
    usuarioId: number,
    productoId: number,
  ): Promise<FavoritoResponseDto> {
    if (!(await this.productos.existsBy({ id: productoId, activo: true }))) {
      throw new NotFoundException('Producto no encontrado.');
    }
    try {
      // La clave compuesta también evita duplicados en peticiones simultáneas.
      await this.favoritos.insert({
        usuario_id: usuarioId,
        producto_id: productoId,
      });
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('El producto ya está en tus favoritos.');
      }
      throw error;
    }
    return { productoId };
  }

  async remove(usuarioId: number, productoId: number): Promise<void> {
    if (productoId < 1 || productoId > 4294967295)
      throw new BadRequestException('productoId inválido.');
    const resultado = await this.favoritos.delete({
      usuario_id: usuarioId,
      producto_id: productoId,
    });
    if (!resultado.affected)
      throw new NotFoundException('El producto no está en tus favoritos.');
  }
}
