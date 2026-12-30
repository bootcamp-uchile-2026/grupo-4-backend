import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import type { Actor } from 'src/common/decorators/actor.decorator';
import {
  aCentavos,
  centavosADecimal,
  precioUnitarioVigenteCentavos,
} from 'src/common/utils/dinero.util';
import { problemaDisponibilidad } from 'src/pedidos/disponibilidad.helper';
import { PedidoItemResponseDto } from '../pedidos/dto/pedido-item-response.dto';
import { PedidoItem } from '../pedidos/entities/pedido-item.entity';
import { Pedido } from '../pedidos/entities/pedido.entity';
import { buscarPedidoAccesible } from 'src/pedidos/pedido-acceso.helper';
import { PedidosService } from '../pedidos/pedidos.service';
import { Producto } from '../productos/entities/producto.entity';
import { CreateDetallePedidoDto } from './dto/create-detalle-pedido.dto';
import { UpdateDetallePedidoDto } from './dto/update-detalle-pedido.dto';

/**
 * Ítems de un pedido. La lectura es del dueño o un ADMIN; la modificación
 * (ADMIN) solo es posible mientras el pedido está Pendiente, porque después
 * ya existe un pago por un monto determinado.
 */
@Injectable()
export class DetallePedidosService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
    @InjectRepository(PedidoItem)
    private readonly items: Repository<PedidoItem>,
    private readonly pedidosService: PedidosService,
  ) {}

  async findAll(
    pedidoId: number,
    actor: Actor,
  ): Promise<PedidoItemResponseDto[]> {
    await buscarPedidoAccesible(this.pedidos, pedidoId, actor);
    const items = await this.items.find({
      where: { pedido_id: pedidoId },
      order: { id: 'ASC' },
    });
    return items.map((i) => this.pedidosService.aItemResponse(i));
  }

  async create(
    pedidoId: number,
    dto: CreateDetallePedidoDto,
    actor: Actor,
  ): Promise<PedidoItemResponseDto> {
    return this.dataSource.transaction('READ COMMITTED', async (manager) => {
      const pedido = await this.pedidoModificable(manager, pedidoId, actor);

      if (
        await manager.existsBy(PedidoItem, {
          pedido_id: pedidoId,
          producto_id: dto.productoId,
        })
      )
        throw new ConflictException(
          'El producto ya está en el pedido; actualiza su cantidad.',
        );

      const producto = await this.bloquearProducto(manager, dto.productoId);
      const problema = problemaDisponibilidad(producto, dto.cantidad);
      if (problema) throw new ConflictException(problema);

      const unitario = precioUnitarioVigenteCentavos(
        producto.precio,
        producto.descuento,
      );
      const item = await manager.getRepository(PedidoItem).save(
        manager.getRepository(PedidoItem).create({
          pedido_id: pedidoId,
          producto_id: producto.id,
          nombre_producto: producto.nombre.slice(0, 180),
          precio_unitario: centavosADecimal(unitario),
          cantidad: dto.cantidad,
          subtotal: centavosADecimal(unitario * dto.cantidad),
        }),
      );
      await this.ajustarStock(manager, producto, -dto.cantidad);
      await this.recalcularTotal(manager, pedido);
      return this.pedidosService.aItemResponse(item);
    });
  }

  async update(
    pedidoId: number,
    itemId: number,
    dto: UpdateDetallePedidoDto,
    actor: Actor,
  ): Promise<PedidoItemResponseDto> {
    return this.dataSource.transaction('READ COMMITTED', async (manager) => {
      const pedido = await this.pedidoModificable(manager, pedidoId, actor);
      const item = await this.buscarItem(manager, pedidoId, itemId);

      const diferencia = dto.cantidad - item.cantidad;
      if (diferencia !== 0) {
        const producto = await this.bloquearProducto(manager, item.producto_id);
        if (diferencia > 0) {
          const problema = problemaDisponibilidad(producto, diferencia);
          if (problema) throw new ConflictException(problema);
        }
        await this.ajustarStock(manager, producto, -diferencia);

        // El precio acordado al crear el ítem se respeta.
        item.cantidad = dto.cantidad;
        item.subtotal = centavosADecimal(
          aCentavos(item.precio_unitario) * dto.cantidad,
        );
        await manager.getRepository(PedidoItem).save(item);
        await this.recalcularTotal(manager, pedido);
      }
      return this.pedidosService.aItemResponse(item);
    });
  }

  async remove(pedidoId: number, itemId: number, actor: Actor): Promise<void> {
    await this.dataSource.transaction('READ COMMITTED', async (manager) => {
      const pedido = await this.pedidoModificable(manager, pedidoId, actor);
      const item = await this.buscarItem(manager, pedidoId, itemId);

      if ((await manager.countBy(PedidoItem, { pedido_id: pedidoId })) <= 1)
        throw new ConflictException(
          'El pedido debe conservar al menos un ítem; cancélalo en su lugar.',
        );

      const producto = await this.bloquearProducto(manager, item.producto_id);
      await this.ajustarStock(manager, producto, item.cantidad);
      await manager.getRepository(PedidoItem).remove(item);
      await this.recalcularTotal(manager, pedido);
    });
  }

  // ------------------------------------------------------------- privados

  private async pedidoModificable(
    manager: EntityManager,
    pedidoId: number,
    actor: Actor,
  ): Promise<Pedido> {
    const pedido = await buscarPedidoAccesible(manager, pedidoId, actor, {
      bloquear: true,
    });
    if (pedido.estado !== 'PENDING')
      throw new ConflictException(
        'Solo se pueden modificar los ítems de un pedido Pendiente.',
      );
    return pedido;
  }

  private async buscarItem(
    manager: EntityManager,
    pedidoId: number,
    itemId: number,
  ): Promise<PedidoItem> {
    const item = await manager.findOneBy(PedidoItem, {
      id: itemId,
      pedido_id: pedidoId,
    });
    if (!item) throw new NotFoundException('Ítem del pedido no encontrado.');
    return item;
  }

  private async bloquearProducto(
    manager: EntityManager,
    productoId: number,
  ): Promise<Producto> {
    const producto = await manager
      .getRepository(Producto)
      .createQueryBuilder('p')
      .setLock('pessimistic_write')
      .where('p.id = :productoId', { productoId })
      .getOne();
    if (!producto) throw new NotFoundException('Producto no encontrado.');
    return producto;
  }

  /** Suma `delta` al stock (negativo = descuenta). */
  private async ajustarStock(
    manager: EntityManager,
    producto: Producto,
    delta: number,
  ): Promise<void> {
    await manager.query(
      'UPDATE productos SET stock_cantidad = stock_cantidad + ? WHERE id = ?',
      [delta, producto.id],
    );
  }

  /** total = suma de subtotales + costo de envío ya cobrado. */
  private async recalcularTotal(
    manager: EntityManager,
    pedido: Pedido,
  ): Promise<void> {
    const items = await manager.findBy(PedidoItem, { pedido_id: pedido.id });
    const subtotal = items.reduce((s, i) => s + aCentavos(i.subtotal), 0);
    await manager.update(Pedido, pedido.id, {
      total: centavosADecimal(subtotal + aCentavos(pedido.costo_envio)),
    });
  }
}
