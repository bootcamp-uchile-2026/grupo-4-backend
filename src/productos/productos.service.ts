import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AtributoSensorial, Acompanamiento } from './entities/ficha.entity';
import { FichaDto } from './dto/ficha.dto';
import { hoyISO } from '../common/utils/fecha.util';
import { EntityManager, In, Repository } from 'typeorm';

import { Categoria } from '../categorias/entities/categoria.entity';
import { Producto } from './entities/producto.entity';
import { Proveedor } from '../proveedores/entities/proveedor.entity';
import { Imagen } from '../archivos/entities/imagen.entity';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { ProductosPaginadosDto } from './dto/productos-paginados.dto';
import { ProductoQueryDto } from './dto/producto-query.dto';
import { ProductoResponseDto } from './dto/producto-response.dto';
import { TipoConservacion } from './enums/tipo-conservacion.enum';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import type { JwtPayload } from '../autenticacion/guards/auth.guard';
import { ArchivosService } from '../archivos/archivos.service';
import { ImagenResponseDto } from '../archivos/dto/imagen-response.dto';

@Injectable()
export class ProductosService {
  constructor(
    @InjectRepository(Producto)
    private readonly repository: Repository<Producto>,

    @InjectRepository(Proveedor)
    private readonly proveedoresRepository: Repository<Proveedor>,

    @InjectRepository(Imagen)
    private readonly imagenesRepository: Repository<Imagen>,

    private readonly archivosService: ArchivosService,
  ) {}

  private async obtenerProveedorId(usuario: JwtPayload): Promise<number> {
    const proveedor = await this.proveedoresRepository.findOne({
      where: { usuario_id: usuario.sub },
    });

    if (!proveedor) {
      throw new ForbiddenException('El usuario no tiene un proveedor asociado');
    }

    return proveedor.id;
  }

  private async validarPropiedad(
    producto: Producto,
    usuario: JwtPayload,
  ): Promise<void> {
    if (usuario.role === RolUsuario.ADMIN) {
      return;
    }

    if (usuario.role !== RolUsuario.PROVEEDOR) {
      throw new ForbiddenException(
        'No tienes permisos para gestionar productos',
      );
    }

    const proveedorId = await this.obtenerProveedorId(usuario);

    if (producto.proveedor_id !== proveedorId) {
      throw new ForbiddenException(
        'No tienes permisos para modificar este producto',
      );
    }
  }

  private toResponse(
    producto: Producto,
    valoracion = 0,
    cantidadResenas = 0,
    ficha: FichaDto = {},
  ): ProductoResponseDto {
    const precio = Number(producto.precio);
    const descuento = Number(producto.descuento);

    return {
      id: producto.id,
      nombre: producto.nombre,
      lote: producto.lote ?? null,
      fechaElaboracion: producto.fecha_elaboracion ?? null,
      formato: producto.formato ?? null,
      nota: producto.nota ?? null,
      perfilSensorial: ficha.perfilSensorial ?? [],
      acompanamientos: ficha.acompanamientos ?? [],
      descripcion: producto.descripcion ?? '',
      ingredientes: producto.ingredientes ?? '',
      valorNutricional: producto.valor_nutricional ?? '',
      categoriaId: producto.categoria_id,
      proveedorId: producto.proveedor_id,
      precio,
      fechaVencimiento: producto.fecha_vencimiento
        ? new Date(producto.fecha_vencimiento)
        : null,
      descuento,
      precioDescuento: Math.round(precio * (1 - descuento / 100) * 100) / 100,
      imagenes: (producto.imagenes ?? []).map((imagen) => ({
        id: imagen.id,
        ruta: imagen.ruta,
        esPrincipal: imagen.es_principal,
      })),
      tipoConservacion: (producto.tipo_conservacion ??
        TipoConservacion.AMBIENTE) as TipoConservacion,
      valoracion,
      cantidadResenas,
      stock: producto.stock_cantidad,
      disponible: producto.stock_cantidad > 0,
      destacado: producto.favorito,
    };
  }

  private async toResponses(
    productos: Producto[],
  ): Promise<ProductoResponseDto[]> {
    if (productos.length === 0) return [];

    const ids = productos.map((producto) => producto.id);
    const fichas = new Map<number, FichaDto>(
      ids.map((id) => [id, { perfilSensorial: [], acompanamientos: [] }]),
    );
    const opciones = {
      where: { producto_id: In(ids) },
      order: { posicion: 'ASC' as const },
    };
    const [atributos, acompanamientos] = await Promise.all([
      this.repository.manager.find(AtributoSensorial, opciones),
      this.repository.manager.find(Acompanamiento, opciones),
    ]);
    for (const { producto_id, nombre, nivel, texto } of atributos) {
      fichas.get(producto_id)?.perfilSensorial?.push({ nombre, nivel, texto });
    }
    for (const { producto_id, nombre } of acompanamientos) {
      fichas.get(producto_id)?.acompanamientos?.push(nombre);
    }

    const imagenes = await this.repository.manager.getRepository(Imagen).find({
      where: {
        producto_id: In(ids),
      },
      order: {
        es_principal: 'DESC',
        id: 'ASC',
      },
    });

    const imagenesPorProducto = new Map<number, Imagen[]>();

    for (const imagen of imagenes) {
      if (imagen.producto_id === null) continue;

      const grupo = imagenesPorProducto.get(imagen.producto_id) ?? [];
      grupo.push(imagen);
      imagenesPorProducto.set(imagen.producto_id, grupo);
    }

    for (const producto of productos) {
      producto.imagenes = imagenesPorProducto.get(producto.id) ?? [];
    }

    const valoraciones = await this.repository.manager
      .createQueryBuilder()
      .select('resena.producto_id', 'productoId')
      .addSelect('AVG(resena.estrellas)', 'promedio')
      .addSelect('COUNT(*)', 'cantidad')
      .from('resenas', 'resena')
      .where('resena.producto_id IN (:...ids)', { ids })
      .groupBy('resena.producto_id')
      .getRawMany<{
        productoId: number;
        promedio: string;
        cantidad: string;
      }>();

    const porProducto = new Map(
      valoraciones.map((item) => [Number(item.productoId), item]),
    );

    return productos.map((producto) => {
      const fila = porProducto.get(producto.id);
      if (!fila)
        return this.toResponse(producto, 0, 0, fichas.get(producto.id));
      return this.toResponse(
        producto,
        Math.round(Number(fila.promedio) * 100) / 100,
        Number(fila.cantidad),
        fichas.get(producto.id),
      );
    });
  }

  async findAll(
    query: ProductoQueryDto,
  ): Promise<ProductoResponseDto[] | ProductosPaginadosDto> {
    const qb = this.repository
      .createQueryBuilder('producto')
      .where('producto.activo = :activo', { activo: true });

    if (query.nombre !== undefined) {
      qb.andWhere('producto.nombre LIKE :nombre', {
        nombre: `%${query.nombre.trim()}%`,
      });
    }

    if (query.categoriaId !== undefined) {
      qb.andWhere('producto.categoria_id IN (:...categoriaId)', {
        categoriaId: query.categoriaId,
      });
    }

    if (query.proveedorId !== undefined) {
      qb.andWhere('producto.proveedor_id = :proveedorId', {
        proveedorId: query.proveedorId,
      });
    }

    if (query.precioMin !== undefined) {
      qb.andWhere('producto.precio >= :precioMin', {
        precioMin: query.precioMin,
      });
    }

    if (query.precioMax !== undefined) {
      qb.andWhere('producto.precio <= :precioMax', {
        precioMax: query.precioMax,
      });
    }

    if (
      query.precioMin !== undefined &&
      query.precioMax !== undefined &&
      query.precioMin > query.precioMax
    ) {
      throw new BadRequestException(
        'precioMin no puede ser mayor que precioMax',
      );
    }

    if (query.tipoConservacion !== undefined) {
      qb.andWhere('producto.tipo_conservacion = :tipoConservacion', {
        tipoConservacion: query.tipoConservacion,
      });
    }

    if (query.destacado !== undefined) {
      qb.andWhere('producto.favorito = :destacado', {
        destacado: query.destacado,
      });
    }

    if (query.disponible !== undefined) {
      qb.andWhere(
        query.disponible
          ? 'producto.stock_cantidad > 0'
          : 'producto.stock_cantidad = 0',
      );
    }

    if (query.tieneDescuento !== undefined) {
      qb.andWhere(
        query.tieneDescuento
          ? 'producto.descuento > 0'
          : 'producto.descuento = 0',
      );
    }

    switch (query.orden) {
      case 'ventas':
        qb.addSelect(
          `(SELECT COALESCE(SUM(item.cantidad), 0)
            FROM pedido_items item JOIN pedidos pedido ON pedido.id = item.pedido_id
            WHERE item.producto_id = producto.id AND pedido.estado IN (:...estadosVenta))`,
          'unidadesVendidas',
        )
          .setParameter('estadosVenta', [
            'CONFIRMED',
            'PREPARING',
            'SHIPPED',
            'DELIVERED',
          ])
          .orderBy('unidadesVendidas', 'DESC');
        break;
      case 'valoracion':
        qb.addSelect(
          '(SELECT COALESCE(AVG(r.estrellas), 0) FROM resenas r WHERE r.producto_id = producto.id)',
          'promedioOrden',
        ).orderBy('promedioOrden', 'DESC');
        break;
      case 'precio_asc':
      case 'precio_desc':
        qb.addSelect(
          'ROUND(producto.precio * (100 - producto.descuento) / 100, 2)',
          'precioFinal',
        ).orderBy('precioFinal', query.orden === 'precio_asc' ? 'ASC' : 'DESC');
        break;
      case 'nombre_asc':
      case 'nombre_desc':
        qb.orderBy(
          'producto.nombre',
          query.orden === 'nombre_asc' ? 'ASC' : 'DESC',
        );
        break;
    }

    // El ID desempata para que las páginas tengan un orden estable.
    qb.addOrderBy('producto.id', query.orden === 'recientes' ? 'DESC' : 'ASC');

    const paginar = query.pagina !== undefined || query.limite !== undefined;
    const pagina = query.pagina ?? 1;
    const limite = query.limite ?? 9;
    if (paginar) qb.skip((pagina - 1) * limite).take(limite);

    let productos: ProductoResponseDto[];
    if (query.orden === 'ventas') {
      // Recuperar el mismo agregado que usa el ranking, sin consultas por producto.
      const { raw, entities } = await qb.getRawAndEntities<{
        producto_id: number;
        unidadesVendidas: string | number;
      }>();
      const ventas = new Map(
        raw.map((fila) => [
          Number(fila.producto_id),
          Number(fila.unidadesVendidas),
        ]),
      );
      productos = (await this.toResponses(entities)).map((p) => ({
        ...p,
        unidadesVendidas: ventas.get(p.id) ?? 0,
      }));
    } else {
      productos = await this.toResponses(await qb.getMany());
    }
    if (!paginar) return productos;
    const total = await qb.getCount();
    return {
      productos,
      total,
      pagina,
      limite,
      totalPaginas: Math.ceil(total / limite),
    };
  }

  async findOne(id: number): Promise<ProductoResponseDto> {
    const producto = await this.repository.findOne({
      where: { id, activo: true },
    });

    if (!producto) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }

    const [respuesta] = await this.toResponses([producto]);
    return respuesta;
  }

  private async validarReferencias(
    categoriaId?: number,
    proveedorId?: number,
  ): Promise<void> {
    if (
      categoriaId !== undefined &&
      (categoriaId === null ||
        !(await this.repository.manager
          .getRepository(Categoria)
          .existsBy({ id: categoriaId })))
    ) {
      throw new NotFoundException('Categoría no encontrada');
    }
    if (
      proveedorId !== undefined &&
      (proveedorId === null ||
        !(await this.proveedoresRepository.existsBy({ id: proveedorId })))
    ) {
      throw new NotFoundException('Proveedor no encontrado');
    }
  }

  private aplicarFicha(producto: Producto, dto: FichaDto) {
    if (dto.lote !== undefined) producto.lote = dto.lote;
    if (dto.formato !== undefined) producto.formato = dto.formato;
    if (dto.nota !== undefined) producto.nota = dto.nota;
    if (dto.fechaElaboracion !== undefined)
      producto.fecha_elaboracion = dto.fechaElaboracion;
    const fecha = producto.fecha_elaboracion;
    if (!fecha) return;
    if (fecha > hoyISO())
      throw new BadRequestException(
        'La fecha de elaboración no puede ser futura.',
      );
    const vencimiento = producto.fecha_vencimiento;
    if (vencimiento && fecha > new Date(vencimiento).toISOString().slice(0, 10))
      throw new BadRequestException(
        'La elaboración no puede ser posterior al vencimiento.',
      );
  }

  private async guardarListas(
    manager: EntityManager,
    producto_id: number,
    dto: FichaDto,
  ) {
    if (dto.perfilSensorial !== undefined) {
      await manager.delete(AtributoSensorial, { producto_id });
      if (dto.perfilSensorial.length)
        await manager.insert(
          AtributoSensorial,
          dto.perfilSensorial.map(({ nombre, nivel, texto }, posicion) => ({
            producto_id,
            posicion,
            nombre,
            nivel,
            texto,
          })),
        );
    }
    if (dto.acompanamientos !== undefined) {
      await manager.delete(Acompanamiento, { producto_id });
      if (dto.acompanamientos.length)
        await manager.insert(
          Acompanamiento,
          dto.acompanamientos.map((nombre, posicion) => ({
            producto_id,
            posicion,
            nombre,
          })),
        );
    }
  }

  async create(
    dto: CreateProductoDto,
    usuario: JwtPayload,
    imagenes: Express.Multer.File[] = [],
  ): Promise<ProductoResponseDto> {
    let proveedorId = dto.proveedorId;

    if (usuario.role === RolUsuario.PROVEEDOR) {
      if (dto.destacado) {
        throw new ForbiddenException('Solo ADMIN puede destacar productos.');
      }
      proveedorId = await this.obtenerProveedorId(usuario);
    } else if (usuario.role === RolUsuario.ADMIN) {
      if (proveedorId === undefined) {
        throw new BadRequestException(
          'proveedorId es obligatorio para administradores',
        );
      }
    } else {
      throw new ForbiddenException('No tienes permisos para crear productos');
    }

    await this.validarReferencias(dto.categoriaId, proveedorId);

    const producto = this.repository.create({
      nombre: dto.nombre,
      descripcion: dto.descripcion,
      ingredientes: dto.ingredientes,
      valor_nutricional: dto.valorNutricional ?? null,
      categoria_id: dto.categoriaId,
      proveedor_id: proveedorId,
      precio: String(dto.precio),
      descuento: String(dto.descuento ?? 0),
      fecha_vencimiento: dto.fechaVencimiento ?? null,
      tipo_conservacion: dto.tipoConservacion,
      favorito: dto.destacado ?? false,
      stock_cantidad: dto.stock ?? 0,
      stock_minimo: dto.stockMinimo ?? 0,
      activo: true,
    });

    this.aplicarFicha(producto, dto);
    const rutas: string[] = [];
    try {
      return await this.repository.manager.transaction(async (manager) => {
        const guardado = await manager.getRepository(Producto).save(producto);
        const repo = manager.getRepository(Imagen);
        guardado.imagenes = [];
        for (const archivo of imagenes) {
          const foto = await this.archivosService.guardarImagen(
            archivo,
            'productos',
          );
          rutas.push(foto.ruta);
          const imagen = await repo.save(
            repo.create({
              producto_id: guardado.id,
              proveedor_id: null,
              nombre: foto.nombre,
              ruta: foto.ruta,
              mime_type: foto.mimeType,
              tamano: String(foto.tamano),
              es_principal: guardado.imagenes.length === 0,
            }),
          );
          guardado.imagenes.push(imagen);
        }
        await this.guardarListas(manager, guardado.id, dto);
        return this.toResponse(guardado, 0, 0, dto);
      });
    } catch (error) {
      // El rollback de MySQL no elimina las imágenes del disco.
      await Promise.allSettled(
        rutas.map((ruta) => this.archivosService.eliminarImagen(ruta)),
      );
      throw error;
    }
  }

  async update(
    id: number,
    dto: UpdateProductoDto,
    usuario: JwtPayload,
  ): Promise<ProductoResponseDto> {
    await this.repository.manager.transaction(async (manager) => {
      const producto = await manager.findOne(Producto, {
        where: { id, activo: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!producto) {
        throw new NotFoundException(`Producto con ID ${id} no encontrado`);
      }

      await this.validarPropiedad(producto, usuario);

      if (
        usuario.role === RolUsuario.PROVEEDOR &&
        dto.proveedorId !== undefined &&
        dto.proveedorId !== producto.proveedor_id
      ) {
        throw new ForbiddenException(
          'No puedes cambiar el proveedor de un producto',
        );
      }

      await this.validarReferencias(dto.categoriaId, dto.proveedorId);

      if (dto.nombre !== undefined) {
        producto.nombre = dto.nombre;
      }

      if (dto.descripcion !== undefined) {
        producto.descripcion = dto.descripcion;
      }

      if (dto.ingredientes !== undefined) {
        producto.ingredientes = dto.ingredientes;
      }

      if (dto.valorNutricional !== undefined) {
        producto.valor_nutricional = dto.valorNutricional;
      }

      if (dto.categoriaId !== undefined) {
        producto.categoria_id = dto.categoriaId;
      }

      if (dto.proveedorId !== undefined && usuario.role === RolUsuario.ADMIN) {
        producto.proveedor_id = dto.proveedorId;
      }

      if (dto.precio !== undefined) {
        producto.precio = String(dto.precio);
      }

      if (dto.descuento !== undefined) {
        producto.descuento = String(dto.descuento);
      }

      if (dto.fechaVencimiento !== undefined) {
        producto.fecha_vencimiento = dto.fechaVencimiento;
      }

      if (dto.tipoConservacion !== undefined) {
        producto.tipo_conservacion = dto.tipoConservacion;
      }

      if (dto.destacado !== undefined) {
        if (
          usuario.role !== RolUsuario.ADMIN &&
          dto.destacado !== producto.favorito
        ) {
          throw new ForbiddenException(
            'Solo ADMIN puede cambiar los destacados de la tienda.',
          );
        }
        producto.favorito = dto.destacado;
      }

      this.aplicarFicha(producto, dto);
      await manager.save(producto);
      await this.guardarListas(manager, id, dto);
    });
    return this.findOne(id);
  }

  async remove(id: number, usuario: JwtPayload): Promise<void> {
    const producto = await this.repository.findOne({
      where: { id, activo: true },
    });

    if (!producto) {
      throw new NotFoundException(`Producto con ID ${id} no encontrado`);
    }

    await this.validarPropiedad(producto, usuario);

    producto.activo = false;
    await this.repository.save(producto);
  }

  async subirImagen(
    productoId: number,
    archivo: Express.Multer.File,
    usuario: JwtPayload,
  ): Promise<ImagenResponseDto> {
    const producto = await this.repository.findOne({
      where: { id: productoId, activo: true },
    });

    if (!producto) {
      throw new NotFoundException(
        `Producto con ID ${productoId} no encontrado`,
      );
    }

    await this.validarPropiedad(producto, usuario);

    const archivoGuardado = await this.archivosService.guardarImagen(
      archivo,
      'productos',
    );

    try {
      return await this.repository.manager.transaction(async (manager) => {
        const productoBloqueado = await manager
          .getRepository(Producto)
          .findOne({
            where: { id: productoId, activo: true },
            lock: { mode: 'pessimistic_write' },
          });

        if (!productoBloqueado) {
          throw new NotFoundException(
            `Producto con ID ${productoId} no encontrado`,
          );
        }

        await this.validarPropiedad(productoBloqueado, usuario);

        const repositorioImagenes = manager.getRepository(Imagen);
        const cantidadImagenes = await repositorioImagenes.count({
          where: { producto_id: productoId },
        });

        const imagen = repositorioImagenes.create({
          producto_id: productoId,
          proveedor_id: null,
          nombre: archivoGuardado.nombre,
          ruta: archivoGuardado.ruta,
          mime_type: archivoGuardado.mimeType,
          tamano: String(archivoGuardado.tamano),
          es_principal: cantidadImagenes === 0,
        });

        const guardada = await repositorioImagenes.save(imagen);

        return {
          id: guardada.id,
          ruta: guardada.ruta,
          esPrincipal: guardada.es_principal,
        };
      });
    } catch (error) {
      try {
        await this.archivosService.eliminarImagen(archivoGuardado.ruta);
      } catch {
        // Conservamos el error original de la operación de base de datos.
      }
      throw error;
    }
  }

  async establecerImagenPrincipal(
    productoId: number,
    imagenId: number,
    usuario: JwtPayload,
  ): Promise<ImagenResponseDto> {
    return this.repository.manager.transaction(async (manager) => {
      const producto = await manager.getRepository(Producto).findOne({
        where: { id: productoId, activo: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!producto) {
        throw new NotFoundException(
          `Producto con ID ${productoId} no encontrado`,
        );
      }

      await this.validarPropiedad(producto, usuario);

      const repositorioImagenes = manager.getRepository(Imagen);
      const imagen = await repositorioImagenes.findOne({
        where: { id: imagenId, producto_id: productoId },
      });

      if (!imagen) {
        throw new NotFoundException(
          `Imagen con ID ${imagenId} no encontrada para este producto`,
        );
      }

      await repositorioImagenes.update(
        { producto_id: productoId, es_principal: true },
        { es_principal: false },
      );

      imagen.es_principal = true;
      const guardada = await repositorioImagenes.save(imagen);

      return {
        id: guardada.id,
        ruta: guardada.ruta,
        esPrincipal: guardada.es_principal,
      };
    });
  }

  async eliminarImagen(
    productoId: number,
    imagenId: number,
    usuario: JwtPayload,
  ): Promise<void> {
    const rutaImagen = await this.repository.manager.transaction(
      async (manager) => {
        const producto = await manager.getRepository(Producto).findOne({
          where: { id: productoId, activo: true },
          lock: { mode: 'pessimistic_write' },
        });

        if (!producto) {
          throw new NotFoundException(
            `Producto con ID ${productoId} no encontrado`,
          );
        }

        await this.validarPropiedad(producto, usuario);

        const repositorioImagenes = manager.getRepository(Imagen);

        const imagen = await repositorioImagenes.findOne({
          where: { id: imagenId, producto_id: productoId },
        });

        if (!imagen) {
          throw new NotFoundException(
            `Imagen con ID ${imagenId} no encontrada para este producto`,
          );
        }

        await repositorioImagenes.remove(imagen);

        if (imagen.es_principal) {
          const siguienteImagen = await repositorioImagenes.findOne({
            where: { producto_id: productoId },
            order: { id: 'ASC' },
          });

          if (siguienteImagen) {
            siguienteImagen.es_principal = true;
            await repositorioImagenes.save(siguienteImagen);
          }
        }

        return imagen.ruta;
      },
    );

    await this.archivosService.eliminarImagen(rutaImagen);
  }
}
