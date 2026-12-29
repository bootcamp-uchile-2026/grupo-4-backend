import { ApiProperty } from '@nestjs/swagger';
import { EstadoPedido } from '../../pedidos/enums/estado-pedido.enum';

export class HistorialPedidoResumenResponseDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador único del pedido',
  })
  id: number;

  @ApiProperty({
    enum: EstadoPedido,
    example: EstadoPedido.CONFIRMADO,
    description: 'Estado actual del pedido',
  })
  estado: EstadoPedido;

  @ApiProperty({
    example: '2026-08-28T15:30:00.000Z',
    type: String,
    format: 'date-time',
    description: 'Fecha y hora en que se creó el pedido',
  })
  fechaCreacion: Date;

  @ApiProperty({
    example: 2,
    minimum: 0,
    description: 'Cantidad total de productos del pedido',
  })
  totalItems: number;

  @ApiProperty({
    example: 11980,
    minimum: 0,
    description: 'Precio total del pedido',
  })
  totalPrice: number;
}
