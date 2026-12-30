import { ApiProperty } from '@nestjs/swagger';
import { CartItemResponseDto } from '../../carrito/dto/cart-item-response.dto';
import { ConfirmacionCompraResponseDto } from '../../confirmacion-compra/dto/confirmacion-compra-response.dto';
import { MetodoEntregaCotizadoDto } from '../../metodos-entrega/dto/response-cotizar-entrega.dto';
import { PedidoResponseDto } from '../../pedidos/dto/pedido-response.dto';

export class PagoCheckoutResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'APROBADO' })
  estado: string;

  @ApiProperty({ example: 11980, description: 'Monto cobrado' })
  monto: number;

  @ApiProperty({
    type: String,
    example: 'SIM-1A2B3C4D5E6F',
    nullable: true,
    description: 'Referencia de la autorización en la pasarela',
  })
  referencia: string | null;

  @ApiProperty({ example: 1, description: 'Método de pago utilizado' })
  metodoPagoId: number;
}

export class CheckoutResponseDto {
  @ApiProperty({ type: () => PedidoResponseDto })
  pedido: PedidoResponseDto;

  @ApiProperty({ type: () => PagoCheckoutResponseDto })
  pago: PagoCheckoutResponseDto;

  @ApiProperty({ type: () => ConfirmacionCompraResponseDto })
  confirmacion: ConfirmacionCompraResponseDto;
}

export class ResumenCheckoutResponseDto {
  @ApiProperty({ type: () => [CartItemResponseDto] })
  items: CartItemResponseDto[];

  @ApiProperty({ example: 2, description: 'Unidades totales' })
  totalItems: number;

  @ApiProperty({ example: 11980, description: 'Subtotal de los productos' })
  subtotal: number;

  @ApiProperty({
    type: () => MetodoEntregaCotizadoDto,
    example: {
      id: 1,
      nombre: 'Despacho estándar',
      tipo: 'DOMICILIO',
      costo: 0,
      gratis: true,
      diasEstimadosMin: 3,
      diasEstimadosMax: 5,
      disponible: true,
      motivoNoDisponible: null,
    },
    nullable: true,
    description: 'Evaluación del método de entrega indicado',
  })
  metodoEntrega: MetodoEntregaCotizadoDto | null;

  @ApiProperty({
    type: Number,
    example: 0,
    nullable: true,
    description: 'Costo de envío (null si aún no se elige método)',
  })
  costoEnvio: number | null;
  @ApiProperty({
    example: 3000,
    minimum: 0,
    description: 'Descuento de suscripción en pesos ya aplicado al despacho.',
  })
  descuentoDespacho: number;

  @ApiProperty({
    type: Number,
    example: 11980,
    nullable: true,
    description: 'Total a pagar (null si aún no se elige método)',
  })
  total: number | null;

  @ApiProperty({
    type: [String],
    example: [],
    description: 'Motivos que impedirían confirmar la compra',
  })
  problemas: string[];

  @ApiProperty({
    example: true,
    description:
      'true si, con lo indicado, la compra puede confirmarse (el checkout vuelve a validar al ejecutarse)',
  })
  puedeConfirmar: boolean;
}
