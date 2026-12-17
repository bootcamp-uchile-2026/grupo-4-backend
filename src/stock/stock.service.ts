import type { StockResponseDto } from './dto/producto-response.dto';
import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Proveedor } from '../proveedores/entities/proveedor.entity';
import type { JwtPayload } from '../autenticacion/guards/auth.guard';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import { Producto } from '../productos/entities/producto.entity';
import { CreateStockDto } from './dto/create-stock.dto';
import { UpdateStockDto } from './dto/update-stock.dto';

@Injectable()
export class StockService {
  constructor(
    @InjectRepository(Producto)
    private readonly productos: Repository<Producto>,
  ) {}
  private response(p: Producto): StockResponseDto {
    return {
      id: p.id,
      productoId: p.id,
      cantidad: p.stock_cantidad,
      stockMinimo: p.stock_minimo,
    };
  }
  private async buscar(productoId: number): Promise<Producto> {
    const p = await this.productos.findOneBy({ id: productoId, activo: true });
    if (!p) throw new NotFoundException('Producto no encontrado.');
    return p;
  }
  async findOne(productoId: number): Promise<StockResponseDto> {
    return this.response(await this.buscar(productoId));
  }
  async create(
    dto: CreateStockDto,
    usuario: JwtPayload,
  ): Promise<StockResponseDto> {
    return this.update(dto.productoId, dto, usuario);
  }

  async update(
    productoId: number,
    dto: UpdateStockDto,
    usuario: JwtPayload,
  ): Promise<StockResponseDto> {
    if (dto.productoId !== undefined && dto.productoId !== productoId) {
      throw new BadRequestException(
        'No se puede reasignar el stock a otro producto.',
      );
    }
    return this.productos.manager.transaction(async (manager) => {
      const repo = manager.getRepository(Producto);
      const p = await repo.findOne({
        where: { id: productoId, activo: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!p) throw new NotFoundException('Producto no encontrado.');
      if (usuario.role !== RolUsuario.ADMIN) {
        if (
          usuario.role !== RolUsuario.PROVEEDOR ||
          !(await manager.getRepository(Proveedor).existsBy({
            id: p.proveedor_id,
            usuario_id: usuario.sub,
          }))
        ) {
          throw new ForbiddenException(
            'No tienes permisos para modificar este stock.',
          );
        }
      }
      if (dto.cantidad !== undefined) p.stock_cantidad = dto.cantidad;
      if (dto.stockMinimo !== undefined) p.stock_minimo = dto.stockMinimo;
      return this.response(await repo.save(p));
    });
  }

  async remove(productoId: number, usuario: JwtPayload): Promise<void> {
    await this.update(productoId, { cantidad: 0, stockMinimo: 0 }, usuario);
  }
}
