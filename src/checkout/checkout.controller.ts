import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../autenticacion/guards/auth.guard';

import { CheckoutService } from './checkout.service';
import {
  CheckoutResponseDto,
  ResumenCheckoutResponseDto,
} from './dto/checkout-response.dto';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { ResumenCheckoutDto } from './dto/resumen-checkout.dto';
import { ActorActual } from 'src/common/decorators/actor.decorator';
import type { Actor } from 'src/common/decorators/actor.decorator';

@ApiTags('Checkout')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('checkout')
@ApiResponse({ status: 401, description: 'No autenticado.' })
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @ApiOperation({
    summary: 'Resumen previo de la compra',
    description:
      'Valida el carrito (producto activo, vigente y con stock) y, si se indica método de entrega y dirección, calcula envío y total. No modifica nada ni reserva stock.',
  })
  @ApiResponse({
    status: 200,
    description: 'Resumen calculado. Revisa `problemas` y `puedeConfirmar`.',
    type: ResumenCheckoutResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'La dirección o el método de entrega no existe.',
  })
  @Post('resumen')
  @HttpCode(200)
  resumen(
    @Body() dto: ResumenCheckoutDto,
    @ActorActual() actor: Actor,
  ): Promise<ResumenCheckoutResponseDto> {
    return this.checkoutService.resumen(dto, actor);
  }

  @ApiOperation({
    summary: 'Confirmar la compra',
    description:
      'Ejecuta la compra del carrito en una sola transacción: valida disponibilidad, crea el pedido y descuenta stock, cobra con el método de pago elegido, confirma el pedido, registra facturación (si se envía) y despacho (si es a domicilio), y vacía el carrito. Si algo falla, no se aplica nada. En la pasarela simulada, las tarjetas terminadas en 0002 son rechazadas.',
  })
  @ApiResponse({
    status: 201,
    description: 'Compra realizada correctamente.',
    type: CheckoutResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o el carrito está vacío.',
  })
  @ApiResponse({
    status: 402,
    description:
      'El pago fue rechazado. No se creó el pedido ni se descontó stock.',
  })
  @ApiResponse({
    status: 404,
    description:
      'La dirección, el método de pago o el método de entrega no existe.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Algún producto no está disponible o no tiene stock suficiente (el mensaje lista cada caso).',
  })
  @ApiResponse({
    status: 422,
    description:
      'El método de entrega no sirve para estos productos o comuna, o el método de pago está vencido.',
  })
  @Post()
  create(
    @Body() dto: CreateCheckoutDto,
    @ActorActual() actor: Actor,
  ): Promise<CheckoutResponseDto> {
    return this.checkoutService.create(dto, actor);
  }
}
