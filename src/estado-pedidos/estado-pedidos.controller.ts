import {
  Controller,
  HttpCode,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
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
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import { HistorialEstadoResponseDto } from './dto/historial-estado-pedido.dto';
import { EstadoPedidoResponseDto } from './dto/response-estado-pedido.dto';
import { ActualizarEstadoPedidoDto } from './dto/update-estado-pedido.dto';
import { EstadoPedidosService } from './estado-pedidos.service';

@ApiTags('Estado de pedidos')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(...TODOS_LOS_ROLES)
@Controller('pedidos/:pedidoId/estado')
@ApiParam({
  name: 'pedidoId',
  type: Number,
  example: 1,
  description: 'Identificador único del pedido',
})
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 404, description: 'Pedido no encontrado.' })
export class EstadoPedidosController {
  constructor(private readonly estadoPedidosService: EstadoPedidosService) {}

  @ApiOperation({
    summary: 'Obtener el estado actual de un pedido',
    description:
      'Devuelve el estado actual y los estados a los que puede pasar. Disponible para el dueño del pedido o un ADMIN.',
  })
  @ApiOkResponse({
    type: EstadoPedidoResponseDto,
    description: 'Estado actual del pedido',
  })
  @Get()
  findOne(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @ActorActual() actor: Actor,
  ) {
    return this.estadoPedidosService.obtenerEstado(pedidoId, actor);
  }

  @ApiOperation({
    summary: 'Obtener el historial de estados de un pedido',
    description:
      'Lista cronológica de los cambios de estado, con quién los hizo.',
  })
  @ApiOkResponse({
    type: [HistorialEstadoResponseDto],
    description: 'Historial de estados del pedido',
  })
  @Get('historial')
  historial(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @ActorActual() actor: Actor,
  ) {
    return this.estadoPedidosService.historial(pedidoId, actor);
  }

  @ApiOperation({
    summary: 'Cambiar el estado de un pedido',
    description:
      'Solo ADMIN. Respeta las transiciones válidas: PENDIENTE → CONFIRMADO → EN_PREPARACION → EN_DESPACHO → ENTREGADO; se puede cancelar hasta antes del despacho.',
  })
  @ApiOkResponse({
    type: EstadoPedidoResponseDto,
    description: 'Estado actualizado',
  })
  @ApiResponse({ status: 400, description: 'Estado inválido.' })
  @ApiResponse({ status: 403, description: 'Solo un ADMIN puede hacerlo.' })
  @ApiResponse({ status: 409, description: 'Transición no permitida.' })
  @Roles(RolUsuario.ADMIN)
  @Patch()
  update(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @Body() dto: ActualizarEstadoPedidoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.estadoPedidosService.cambiarEstado(pedidoId, dto, actor);
  }

  @ApiOperation({
    summary: 'Cancelar un pedido',
    description:
      'El dueño puede cancelar mientras el pedido esté PENDIENTE o CONFIRMADO; un ADMIN hasta antes del despacho. Devuelve el stock y deja el pago pendiente de reembolso.',
  })
  @ApiOkResponse({
    type: EstadoPedidoResponseDto,
    description: 'Pedido cancelado',
  })
  @ApiResponse({
    status: 409,
    description: 'El pedido ya no puede cancelarse.',
  })
  @Post('cancelar')
  @HttpCode(200)
  cancelar(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @ActorActual() actor: Actor,
  ) {
    return this.estadoPedidosService.cancelar(pedidoId, actor);
  }
}
