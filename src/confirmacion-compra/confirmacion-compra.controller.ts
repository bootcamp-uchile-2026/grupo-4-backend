import {
  Controller,
  Get,
  Param,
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
import { ConfirmacionCompraService } from './confirmacion-compra.service';
import { ConfirmacionCompraResponseDto } from './dto/confirmacion-compra-response.dto';

@ApiTags('Confirmación de compra')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(...TODOS_LOS_ROLES)
@Controller('confirmacion-compra')
@ApiResponse({ status: 401, description: 'No autenticado.' })
export class ConfirmacionCompraController {
  constructor(
    private readonly confirmacionCompraService: ConfirmacionCompraService,
  ) {}

  @ApiOperation({
    summary: 'Obtener la confirmación de una compra',
    description:
      'Datos para la pantalla de confirmación de un pedido pagado: número, fecha estimada de entrega, dirección y código de seguimiento. Solo el dueño del pedido o un ADMIN. POST /checkout ya la incluye en su respuesta; este endpoint sirve para volver a mostrarla.',
  })
  @ApiParam({ name: 'pedidoId', type: Number, example: 12345 })
  @ApiResponse({
    status: 200,
    description: 'Confirmación obtenida correctamente.',
    type: ConfirmacionCompraResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Pedido no encontrado.' })
  @ApiResponse({
    status: 409,
    description: 'El pedido aún no está confirmado o fue cancelado.',
  })
  @Get(':pedidoId')
  obtener(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @ActorActual() actor: Actor,
  ): Promise<ConfirmacionCompraResponseDto> {
    return this.confirmacionCompraService.obtener(pedidoId, actor);
  }
}
