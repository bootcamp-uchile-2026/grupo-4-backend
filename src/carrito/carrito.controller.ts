import { Controller, Delete, Get, HttpCode, UseGuards } from '@nestjs/common';
import { ActorActual } from '../common/decorators/actor.decorator';
import type { Actor } from '../common/decorators/actor.decorator';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { CarritoService } from './carrito.service';
import { CartResponseDto } from './dto/cart-response.dto';

/**
 * Carrito del usuario autenticado. Agregar, editar y quitar productos se hace
 * en `/carrito/items`.
 */
@ApiTags('Carrito')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('carrito')
@ApiResponse({ status: 401, description: 'No autenticado.' })
export class CarritoController {
  constructor(private readonly carritoService: CarritoService) {}

  @ApiOperation({
    summary: 'Obtener carrito',
    description:
      'Obtiene el carrito actual del usuario con sus ítems y totales. Si aún no tiene carrito, se crea vacío.',
  })
  @ApiResponse({
    status: 200,
    description: 'Carrito obtenido correctamente.',
    type: CartResponseDto,
  })
  @Get()
  findCart(@ActorActual() actor: Actor): Promise<CartResponseDto> {
    return this.carritoService.obtenerCarrito(actor.id);
  }

  @ApiOperation({
    summary: 'Vaciar carrito',
    description:
      'Elimina todos los productos del carrito del usuario. Es idempotente.',
  })
  @ApiResponse({
    status: 204,
    description: 'Carrito vaciado correctamente.',
  })
  @Delete()
  @HttpCode(204)
  clear(@ActorActual() actor: Actor): Promise<void> {
    return this.carritoService.vaciar(actor.id);
  }
}
