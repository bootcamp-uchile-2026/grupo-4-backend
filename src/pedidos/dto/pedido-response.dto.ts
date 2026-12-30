import { ApiProperty } from '@nestjs/swagger';
import { EstadoPedido } from '../enums/estado-pedido.enum';
import { PedidoItemResponseDto } from './pedido-item-response.dto';

export class PedidoResponseDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador único del pedido',
  })
  id: number;

  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador del usuario que realizó el pedido',
  })
  usuarioId: number;

  @ApiProperty({
    type: () => [PedidoItemResponseDto],
    description: 'Productos incluidos en el pedido',
  })
  items: PedidoItemResponseDto[];

  @ApiProperty({
    example: 2,
    minimum: 0,
    description: 'Cantidad total de productos incluidos en el pedido',
  })
  totalItems: number;

  @ApiProperty({
    example: 11980,
    minimum: 0,
    description: 'Subtotal de los productos (sin envío)',
  })
  subtotal: number;

  @ApiProperty({
    example: 0,
    minimum: 0,
    description: 'Costo de envío cobrado',
  })
  costoEnvio: number;
  @ApiProperty({
    example: 3000,
    minimum: 0,
    description: 'Descuento de suscripción en pesos ya aplicado al despacho.',
  })
  descuentoDespacho: number;

  @ApiProperty({
    example: 11980,
    minimum: 0,
    description: 'Precio total del pedido (productos + envío)',
  })
  totalPrice: number;

  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Dirección de despacho del pedido',
  })
  direccionId: number;

  @ApiProperty({
    type: Number,
    example: 1,
    nullable: true,
    description: 'Método de entrega elegido',
  })
  metodoEntregaId: number | null;

  @ApiProperty({
    enum: EstadoPedido,
    example: EstadoPedido.CONFIRMADO,
    description: 'Estado actual del pedido',
  })
  estado: EstadoPedido;

  @ApiProperty({
    example: '2026-08-28T15:30:00.000Z',
    description: 'Fecha y hora en que se creó el pedido',
    type: String,
    format: 'date-time',
  })
  fechaCreacion: Date;
}
