import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { ActorActual } from 'src/common/decorators/actor.decorator';
import type { Actor } from 'src/common/decorators/actor.decorator';
import { PedidoResponseDto } from '../pedidos/dto/pedido-response.dto';
import { HistorialPedidosPaginadoResponseDto } from './dto/paginado-response-historial-pedido.dto';
import { HistorialPedidosQueryDto } from './dto/query-historial-pedido.dto';
import { HistorialPedidoResumenResponseDto } from './dto/resumen-response-historial-pedido.dto';
import { HistorialPedidosService } from './historial-pedidos.service';

@ApiTags('Historial de pedidos')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('historial-pedidos')
@ApiResponse({ status: 401, description: 'No autenticado.' })
export class HistorialPedidosController {
  constructor(
    private readonly historialPedidosService: HistorialPedidosService,
  ) {}

  @ApiOperation({
    summary: 'Obtener mi historial de pedidos',
    description:
      'Lista paginada de los pedidos del usuario autenticado, con filtros por estado y rango de fechas.',
  })
  @ApiResponse({
    status: 200,
    description: 'Historial obtenido correctamente.',
    type: HistorialPedidosPaginadoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los parámetros de búsqueda no son válidos.',
  })
  @Get()
  findAll(
    @Query() query: HistorialPedidosQueryDto,
    @ActorActual() actor: Actor,
  ): Promise<HistorialPedidosPaginadoResponseDto> {
    return this.historialPedidosService.findAll(actor.id, query);
  }

  @ApiOperation({
    summary: 'Obtener un pedido específico del historial',
    description: 'Resumen de un pedido propio.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({
    status: 200,
    description: 'Pedido obtenido correctamente.',
    type: HistorialPedidoResumenResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado.' })
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<HistorialPedidoResumenResponseDto> {
    return this.historialPedidosService.findOne(actor.id, id);
  }

  @ApiOperation({
    summary: 'Obtener el detalle de un pedido del historial',
    description: 'Pedido propio con todos sus ítems y montos.',
  })
  @ApiParam({ name: 'pedidoId', type: Number, example: 1 })
  @ApiResponse({
    status: 200,
    description: 'Detalle obtenido correctamente.',
    type: PedidoResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado.' })
  @Get(':pedidoId/detalle')
  findDetalle(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @ActorActual() actor: Actor,
  ): Promise<PedidoResponseDto> {
    return this.historialPedidosService.findDetalle(actor.id, pedidoId);
  }
}
