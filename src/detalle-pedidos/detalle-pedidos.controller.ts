import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import {
  ActorActual,
  TODOS_LOS_ROLES,
} from 'src/common/decorators/actor.decorator';
import type { Actor } from 'src/common/decorators/actor.decorator';
import { PedidoItemResponseDto } from '../pedidos/dto/pedido-item-response.dto';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import { DetallePedidosService } from './detalle-pedidos.service';
import { CreateDetallePedidoDto } from './dto/create-detalle-pedido.dto';
import { UpdateDetallePedidoDto } from './dto/update-detalle-pedido.dto';

@ApiTags('Detalle de pedidos')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
@Controller('pedidos/:pedidoId/items')
@ApiParam({
  name: 'pedidoId',
  type: Number,
  example: 1,
  description: 'Identificador único del pedido',
})
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 403, description: 'No tienes permisos.' })
@ApiResponse({ status: 404, description: 'Pedido o ítem no encontrado.' })
export class DetallePedidosController {
  constructor(private readonly detallePedidosService: DetallePedidosService) {}

  @ApiOperation({
    summary: 'Ítems de un pedido',
    description:
      'Obtiene la lista de ítems de un pedido. Solo el dueño del pedido o un ADMIN.',
  })
  @ApiResponse({
    status: 200,
    description: 'Ítems obtenidos correctamente.',
    type: PedidoItemResponseDto,
    isArray: true,
  })
  @Roles(...TODOS_LOS_ROLES)
  @Get()
  findAll(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @ActorActual() actor: Actor,
  ) {
    return this.detallePedidosService.findAll(pedidoId, actor);
  }

  @ApiOperation({
    summary: 'Crear un ítem en un pedido',
    description:
      'Solo ADMIN, y solo en pedidos Pendientes. Descuenta stock y recalcula el total.',
  })
  @ApiResponse({
    status: 201,
    description: 'Ítem creado.',
    type: PedidoItemResponseDto,
  })
  @ApiResponse({
    status: 409,
    description:
      'El pedido no está Pendiente, el producto ya está en el pedido o no hay stock suficiente.',
  })
  @Post()
  create(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @Body() dto: CreateDetallePedidoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.detallePedidosService.create(pedidoId, dto, actor);
  }

  @ApiOperation({
    summary: 'Actualizar un ítem de un pedido',
    description:
      'Solo ADMIN, y solo en pedidos Pendientes. Cambia la cantidad, ajusta el stock y recalcula el total.',
  })
  @ApiParam({
    name: 'itemId',
    type: Number,
    example: 1,
    description: 'Identificador del ítem dentro del pedido',
  })
  @ApiResponse({
    status: 200,
    description: 'Ítem actualizado.',
    type: PedidoItemResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'El pedido no está Pendiente o no hay stock suficiente.',
  })
  @Patch(':itemId')
  update(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @Param('itemId', ParseIntPipe) itemId: number,
    @Body() dto: UpdateDetallePedidoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.detallePedidosService.update(pedidoId, itemId, dto, actor);
  }

  @ApiOperation({
    summary: 'Eliminar un ítem de un pedido',
    description:
      'Solo ADMIN, y solo en pedidos Pendientes. Devuelve el stock y recalcula el total.',
  })
  @ApiParam({
    name: 'itemId',
    type: Number,
    example: 1,
    description: 'Identificador del ítem dentro del pedido',
  })
  @ApiResponse({ status: 204, description: 'Ítem eliminado.' })
  @ApiResponse({
    status: 409,
    description:
      'El pedido no está Pendiente o es su único ítem (cancela el pedido).',
  })
  @Delete(':itemId')
  @HttpCode(204)
  remove(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @Param('itemId', ParseIntPipe) itemId: number,
    @ActorActual() actor: Actor,
  ) {
    return this.detallePedidosService.remove(pedidoId, itemId, actor);
  }
}
