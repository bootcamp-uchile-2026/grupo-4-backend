import {
  ConflictException,
  BadRequestException,
  Logger,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ArchivosService } from '../archivos/archivos.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from './entities/categoria.entity';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

@Injectable()
export class CategoriasService {
  constructor(
    private readonly archivos: ArchivosService,
    @InjectRepository(Categoria)
    private readonly categoriasRepository: Repository<Categoria>,
  ) {}

  async create(
    dto: CreateCategoriaDto,
    imagen?: Express.Multer.File,
  ): Promise<Categoria> {
    return this.guardar(dto, imagen);
  }

  private async limpiar(ruta: string | null) {
    if (!ruta) return;
    try {
      await this.archivos.eliminarImagen(ruta);
    } catch {
      Logger.warn(
        'No se pudo retirar una imagen de categoría del disco.',
        CategoriasService.name,
      );
    }
  }

  private async guardar(
    dto: UpdateCategoriaDto,
    imagen?: Express.Multer.File | null,
    id?: number,
  ): Promise<Categoria> {
    const nueva = imagen
      ? (await this.archivos.guardarImagen(imagen, 'categorias')).ruta
      : null;
    let anterior: string | null = null;
    try {
      const guardada = await this.categoriasRepository.manager.transaction(
        async (manager) => {
          const repo = manager.getRepository(Categoria);
          const categoria =
            id === undefined
              ? repo.create({ imagen: null, descripcion: null })
              : await repo.findOne({
                  where: { id },
                  lock: { mode: 'pessimistic_write' },
                });
          if (!categoria)
            throw new NotFoundException('Categoría no encontrada');
          if (dto.nombre !== undefined) categoria.nombre = dto.nombre;
          if (dto.descripcion !== undefined)
            categoria.descripcion = dto.descripcion;
          if (imagen !== undefined) {
            anterior = categoria.imagen;
            categoria.imagen = nueva;
          }
          return repo.save(categoria);
        },
      );
      await this.limpiar(anterior);
      return guardada;
    } catch (error) {
      await this.limpiar(nueva);
      if (this.isDuplicate(error))
        throw new ConflictException('Ya existe una categoría con ese nombre');
      throw error;
    }
  }

  async findAll(
    nombre?: string,
    orden?: string,
    limite?: number,
  ): Promise<Categoria[]> {
    const query = this.categoriasRepository.createQueryBuilder('categoria');

    if (nombre?.trim()) {
      query.where('categoria.nombre LIKE :nombre', {
        nombre: `%${nombre.trim()}%`,
      });
    }

    if (limite !== undefined) query.limit(limite);
    if (orden === 'productos') {
      return query
        .leftJoin(
          'productos',
          'producto',
          'producto.categoria_id = categoria.id AND producto.activo = 1',
        )
        .groupBy('categoria.id')
        .orderBy('COUNT(producto.id)', 'DESC')
        .addOrderBy('categoria.id', 'ASC')
        .getMany();
    }
    return query
      .orderBy(
        `CASE categoria.nombre
          WHEN 'Lácteos' THEN 1
          WHEN 'Mermeladas' THEN 2
          WHEN 'Aceites' THEN 3
          ELSE 4
        END`,
        'ASC',
      )
      .addOrderBy('categoria.nombre', 'ASC')
      .getMany();
  }

  async findOne(id: number): Promise<Categoria> {
    const categoria = await this.categoriasRepository.findOneBy({ id });

    if (!categoria) {
      throw new NotFoundException(`Categoría ${id} no encontrada`);
    }

    return categoria;
  }

  async update(
    id: number,
    dto: UpdateCategoriaDto,
    imagen?: Express.Multer.File | null,
  ): Promise<Categoria> {
    if (
      dto.nombre === undefined &&
      dto.descripcion === undefined &&
      imagen === undefined
    )
      throw new BadRequestException(
        'Indica un nombre, una descripción o una imagen.',
      );
    return this.guardar(dto, imagen, id);
  }

  async remove(id: number): Promise<void> {
    try {
      const ruta = await this.categoriasRepository.manager.transaction(
        async (manager) => {
          const repo = manager.getRepository(Categoria);
          const categoria = await repo.findOne({
            where: { id },
            lock: { mode: 'pessimistic_write' },
          });
          if (!categoria)
            throw new NotFoundException('Categoría no encontrada');
          await repo.remove(categoria);
          return categoria.imagen;
        },
      );
      await this.limpiar(ruta);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'driverError' in error &&
        (error as { driverError?: { code?: string } }).driverError?.code ===
          'ER_ROW_IS_REFERENCED_2'
      ) {
        throw new ConflictException(
          'No se puede eliminar una categoría con productos asociados',
        );
      }
      throw error;
    }
  }

  private isDuplicate(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'driverError' in error &&
      (error as { driverError?: { code?: string } }).driverError?.code ===
        'ER_DUP_ENTRY'
    );
  }
}
