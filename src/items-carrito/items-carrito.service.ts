import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CarritoService } from '../carrito/carrito.service';
import { Carrito } from '../carrito/entities/carrito.entity';
import { CartItem } from '../carrito/entities/cart-item.entity';
import {
  centavosAPesos,
  precioUnitarioVigenteCentavos,
} from '../common/utils/dinero.util';
import { normalizarTexto } from '../common/utils/texto.util';
import { problemaDisponibilidad } from '../pedidos/disponibilidad.helper';
import { Producto } from '../productos/entities/producto.entity';
import { TipoConservacion } from '../productos/enums/tipo-conservacion.enum';
import { CreateItemsCarritoDto } from './dto/create-items-carrito.dto';
import { ItemsCarritoQueryDto } from './dto/query-items-carrito.dto';
import { ItemsCarritoResponseDto } from './dto/response-items-carrito.dto';
import { UpdateItemsCarritoDto } from './dto/update-items-carrito.dto';

const MAX_UNIDADES_POR_PRODUCTO = 99;

/**
 * Ítems del carrito del usuario autenticado. El `itemId` de la API es el id
 * del producto: un producto aparece una sola vez por carrito.
 */
@Injectable()
export class ItemsCarritoService {
  constructor(
    @InjectRepository(CartItem)
    private readonly items: Repository<CartItem>,
    @InjectRepository(Carrito)
    private readonly carritos: Repository<Carrito>,
    private readonly dataSource: DataSource,
    private readonly carritoService: CarritoService,
  ) {}

  private aResponse(item: CartItem): ItemsCarritoResponseDto {
    const producto = item.rel_producto;
    const unitario = precioUnitarioVigenteCentavos(
      producto.precio,
      producto.descuento,
    );
    return {
      itemId: producto.id,
      itemName: producto.nombre,
      unitPrice: centavosAPesos(unitario),
      cantidad: item.cantidad,
      subtotal: centavosAPesos(unitario * item.cantidad),
      tipoConservacion:
        (producto.tipo_conservacion as TipoConservacion) ??
        TipoConservacion.AMBIENTE,
    };
  }

  private async cargarItem(
    carritoId: number,
    productoId: number,
  ): Promise<CartItem> {
    const item = await this.items.findOne({
      where: { carrito_id: carritoId, producto_id: productoId },
      relations: { rel_producto: true },
    });
    if (!item)
      throw new NotFoundException('El producto no está en tu carrito.');
    return item;
  }

  private async carritoDe(usuarioId: number): Promise<Carrito | null> {
    return this.carritos.findOneBy({ usuario_id: usuarioId });
  }

  async findAll(
    usuarioId: number,
    query: ItemsCarritoQueryDto,
  ): Promise<ItemsCarritoResponseDto[]> {
    const carrito = await this.carritoDe(usuarioId);
    if (!carrito) return [];

    const items = await this.items.find({
      where: { carrito_id: carrito.id },
      relations: { rel_producto: true },
    });

    // Un carrito es pequeño: se filtra, ordena y pagina en memoria porque el
    // precio unitario y el subtotal son valores calculados.
    let lineas = items.map((i) => this.aResponse(i));
    if (query.search) {
      const buscado = normalizarTexto(query.search);
      lineas = lineas.filter((l) =>
        normalizarTexto(l.itemName).includes(buscado),
      );
    }
    if (query.tipoConservacion)
      lineas = lineas.filter(
        (l) => l.tipoConservacion === query.tipoConservacion,
      );

    const campo = query.sortBy ?? 'itemName';
    const sentido = query.order === 'DESC' ? -1 : 1;
    const clave = (l: ItemsCarritoResponseDto) =>
      campo === 'quantity' ? l.cantidad : l[campo];
    lineas.sort((a, b) => {
      const x = clave(a);
      const y = clave(b);
      const orden =
        typeof x === 'string'
          ? x.localeCompare(y as string, 'es')
          : x - (y as number);
      return orden * sentido || a.itemId - b.itemId;
    });

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    return lineas.slice((page - 1) * limit, page * limit);
  }

  async findOne(
    usuarioId: number,
    itemId: number,
  ): Promise<ItemsCarritoResponseDto> {
    const carrito = await this.carritoDe(usuarioId);
    if (!carrito)
      throw new NotFoundException('El producto no está en tu carrito.');
    return this.aResponse(await this.cargarItem(carrito.id, itemId));
  }

  /** Agrega el producto; si ya estaba, suma las unidades. */
  async create(
    usuarioId: number,
    dto: CreateItemsCarritoDto,
  ): Promise<ItemsCarritoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const carrito = await this.carritoService.obtenerBloqueado(
        usuarioId,
        manager,
      );
      const producto = await manager.findOneBy(Producto, { id: dto.itemId });
      if (!producto) throw new NotFoundException('Producto no encontrado.');

      const repo = manager.getRepository(CartItem);
      const existente = await repo.findOneBy({
        carrito_id: carrito.id,
        producto_id: producto.id,
      });
      const total = (existente?.cantidad ?? 0) + dto.quantity;

      if (total > MAX_UNIDADES_POR_PRODUCTO)
        throw new BadRequestException(
          `No puedes tener más de ${MAX_UNIDADES_POR_PRODUCTO} unidades del mismo producto en el carrito.`,
        );
      const problema = problemaDisponibilidad(producto, total);
      if (problema) throw new ConflictException(problema);

      if (existente) {
        existente.cantidad = total;
        await repo.save(existente);
      } else {
        await repo.save(
          repo.create({
            carrito_id: carrito.id,
            producto_id: producto.id,
            cantidad: total,
          }),
        );
      }
      const item = await repo.findOneOrFail({
        where: { carrito_id: carrito.id, producto_id: producto.id },
        relations: { rel_producto: true },
      });
      return this.aResponse(item);
    });
  }

  /** Fija la cantidad del producto en el carrito. */
  async update(
    usuarioId: number,
    itemId: number,
    dto: UpdateItemsCarritoDto,
  ): Promise<ItemsCarritoResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const carrito = await this.carritoService.obtenerBloqueado(
        usuarioId,
        manager,
      );
      const repo = manager.getRepository(CartItem);
      const item = await repo.findOne({
        where: { carrito_id: carrito.id, producto_id: itemId },
        relations: { rel_producto: true },
      });
      if (!item)
        throw new NotFoundException('El producto no está en tu carrito.');

      const problema = problemaDisponibilidad(item.rel_producto, dto.quantity);
      if (problema) throw new ConflictException(problema);

      item.cantidad = dto.quantity;
      await repo.save(item);
      return this.aResponse(item);
    });
  }

  async remove(usuarioId: number, itemId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const carrito = await this.carritoService.obtenerBloqueado(
        usuarioId,
        manager,
      );
      const resultado = await manager.delete(CartItem, {
        carrito_id: carrito.id,
        producto_id: itemId,
      });
      if (!resultado.affected)
        throw new NotFoundException('El producto no está en tu carrito.');
    });
  }
}
