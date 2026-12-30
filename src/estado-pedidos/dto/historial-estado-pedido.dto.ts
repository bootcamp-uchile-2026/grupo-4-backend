import { ApiProperty } from '@nestjs/swagger';
import { EstadoPedido } from '../../pedidos/enums/estado-pedido.enum'; // ajusta la ruta

export class HistorialEstadoResponseDto {
  @ApiProperty({
    enum: EstadoPedido,
    example: EstadoPedido.CONFIRMADO,
    nullable: true,
    description: 'Estado anterior (null en el registro de creación del pedido)',
  })
  estadoAnterior: EstadoPedido | null;

  @ApiProperty({
    enum: EstadoPedido,
    example: EstadoPedido.EN_PREPARACION,
    description: 'Estado nuevo',
  })
  estadoNuevo: EstadoPedido;

  @ApiProperty({
    type: Number,
    example: 3,
    minimum: 1,
    nullable: true,
    description: 'Usuario que realizó el cambio (null si lo hizo el sistema)',
  })
  usuarioId: number | null;

  @ApiProperty({
    type: String,
    example: 'Pedido recibido en bodega',
    nullable: true,
    description: 'Comentario del cambio, si lo hubo',
  })
  comentario: string | null;

  @ApiProperty({
    example: '2026-08-28T15:30:00.000Z',
    type: String,
    format: 'date-time',
    description: 'Fecha y hora del cambio',
  })
  fecha: Date;
}
