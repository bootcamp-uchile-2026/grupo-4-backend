import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';
import {
  centavosAPesos,
  precioUnitarioVigenteCentavos,
} from '../common/utils/dinero.util';
import { CartItemResponseDto } from './dto/cart-item-response.dto';
import { CartResponseDto } from './dto/cart-response.dto';
import { Carrito } from './entities/carrito.entity';
import { CartItem } from './entities/cart-item.entity';
import { problemaDisponibilidad } from 'src/pedidos/disponibilidad.helper';

@Injectable()
export class CarritoService {
  constructor(
    @InjectRepository(Carrito)
    private readonly carritos: Repository<Carrito>,
    @InjectRepository(CartItem)
    private readonly items: Repository<CartItem>,
    private readonly dataSource: DataSource,
  ) {}

  /** Carrito del usuario; lo crea si no existe (uno por usuario). */
  async obtenerOCrear(
    usuarioId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<Carrito> {
    const repo = manager.getRepository(Carrito);
    const existente = await repo.findOneBy({ usuario_id: usuarioId });
    if (existente) return existente;
    try {
      return await repo.save(repo.create({ usuario_id: usuarioId }));
    } catch (error) {
      // Dos solicitudes simultáneas crearon el carrito a la vez: gana la primera.
      const duplicado =
        error instanceof QueryFailedError &&
        (error.driverError as { errno?: number } | undefined)?.errno === 1062;
      if (duplicado) return repo.findOneByOrFail({ usuario_id: usuarioId });
      throw error;
    }
  }

  /**
   * Carrito del usuario bloqueado (FOR UPDATE) dentro de una transacción:
   * serializa las operaciones concurrentes sobre un mismo carrito.
   */
  async obtenerBloqueado(
    usuarioId: number,
    manager: EntityManager,
  ): Promise<Carrito> {
    const carrito = await this.obtenerOCrear(usuarioId, manager);
    return manager
      .getRepository(Carrito)
      .createQueryBuilder('c')
      .setLock('pessimistic_write')
      .where('c.id = :id', { id: carrito.id })
      .getOneOrFail();
  }

  aItemResponse(item: CartItem): CartItemResponseDto {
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
      stockDisponible: producto.stock_cantidad,
      disponible: problemaDisponibilidad(producto, item.cantidad) === null,
    };
  }

  /** Carrito actual con sus ítems y totales (vacío si aún no tiene ítems). */
  async obtenerCarrito(usuarioId: number): Promise<CartResponseDto> {
    const carrito = await this.obtenerOCrear(usuarioId);
    const items = await this.items.find({
      where: { carrito_id: carrito.id },
      relations: { rel_producto: true },
      order: { id: 'ASC' },
    });

    const lineas = items.map((i) => this.aItemResponse(i));
    return {
      cartId: carrito.id,
      userId: usuarioId,
      items: lineas,
      totalItems: lineas.reduce((suma, l) => suma + l.cantidad, 0),
      totalPrice: centavosAPesos(
        items.reduce(
          (suma, i) =>
            suma +
            precioUnitarioVigenteCentavos(
              i.rel_producto.precio,
              i.rel_producto.descuento,
            ) *
              i.cantidad,
          0,
        ),
      ),
    };
  }

  /** Elimina todos los ítems del carrito. Es idempotente. */
  async vaciar(usuarioId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const carrito = await manager
        .getRepository(Carrito)
        .findOneBy({ usuario_id: usuarioId });
      if (carrito) await manager.delete(CartItem, { carrito_id: carrito.id });
    });
  }
}
