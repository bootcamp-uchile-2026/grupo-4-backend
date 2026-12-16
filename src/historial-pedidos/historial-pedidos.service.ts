import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  FindOptionsWhere,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { PedidoResponseDto } from '../pedidos/dto/pedido-response.dto';
import { PedidoItem } from '../pedidos/entities/pedido-item.entity';
import { Pedido } from '../pedidos/entities/pedido.entity';
import {
  ESTADO_PEDIDO_A_DB,
  estadoDesdeDb,
} from '../pedidos/enums/estado-pedido.enum';
import { PedidosService } from '../pedidos/pedidos.service';
import { HistorialPedidosPaginadoResponseDto } from './dto/paginado-response-historial-pedido.dto';
import { HistorialPedidosQueryDto } from './dto/query-historial-pedido.dto';
import { HistorialPedidoResumenResponseDto } from './dto/resumen-response-historial-pedido.dto';

/** Historial de compras del propio usuario (sin importar su rol). */
@Injectable()
export class HistorialPedidosService {
  constructor(
    @InjectRepository(Pedido)
    private readonly pedidos: Repository<Pedido>,
    @InjectRepository(PedidoItem)
    private readonly items: Repository<PedidoItem>,
    private readonly pedidosService: PedidosService,
  ) {}

  private resumir(
    pedido: Pedido,
    totalItems: number,
  ): HistorialPedidoResumenResponseDto {
    return {
      id: pedido.id,
      estado: estadoDesdeDb(pedido.estado),
      fechaCreacion: pedido.creado_en,
      totalItems,
      totalPrice: Number(pedido.total),
    };
  }

  /** Unidades totales por pedido, en una sola consulta. */
  private async unidadesPorPedido(ids: number[]): Promise<Map<number, number>> {
    if (!ids.length) return new Map();
    const filas = await this.items
      .createQueryBuilder('i')
      .select('i.pedido_id', 'pedidoId')
      .addSelect('SUM(i.cantidad)', 'unidades')
      .where('i.pedido_id IN (:...ids)', { ids })
      .groupBy('i.pedido_id')
      .getRawMany<{ pedidoId: number; unidades: string }>();
    return new Map(filas.map((f) => [Number(f.pedidoId), Number(f.unidades)]));
  }

  async findAll(
    usuarioId: number,
    query: HistorialPedidosQueryDto,
  ): Promise<HistorialPedidosPaginadoResponseDto> {
    const { desde, hasta } = query;
    if (desde && hasta && desde > hasta)
      throw new BadRequestException('desde no puede ser posterior a hasta.');

    const where: FindOptionsWhere<Pedido> = { usuario_id: usuarioId };
    if (query.estado) where.estado = ESTADO_PEDIDO_A_DB[query.estado];
    if (desde && hasta) where.creado_en = Between(desde, hasta);
    else if (desde) where.creado_en = MoreThanOrEqual(desde);
    else if (hasta) where.creado_en = LessThanOrEqual(hasta);

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const sentido = query.order ?? 'DESC';
    const [pedidos, total] = await this.pedidos.findAndCount({
      where,
      order: { creado_en: sentido, id: sentido },
      skip: (page - 1) * limit,
      take: limit,
    });

    const unidades = await this.unidadesPorPedido(pedidos.map((p) => p.id));
    return {
      data: pedidos.map((p) => this.resumir(p, unidades.get(p.id) ?? 0)),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(
    usuarioId: number,
    id: number,
  ): Promise<HistorialPedidoResumenResponseDto> {
    const pedido = await this.pedidos.findOneBy({ id, usuario_id: usuarioId });
    if (!pedido) throw new NotFoundException('Pedido no encontrado.');
    const unidades = await this.unidadesPorPedido([id]);
    return this.resumir(pedido, unidades.get(id) ?? 0);
  }

  findDetalle(usuarioId: number, pedidoId: number): Promise<PedidoResponseDto> {
    // Se consulta como cliente aunque sea ADMIN: es "mi" historial.
    return this.pedidosService.findOne(pedidoId, {
      id: usuarioId,
      esAdmin: false,
    });
  }
}
