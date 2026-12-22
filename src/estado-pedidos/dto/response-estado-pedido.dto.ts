import { ApiProperty } from '@nestjs/swagger';
import { EstadoPedido } from '../../pedidos/enums/estado-pedido.enum';

export class EstadoPedidoResponseDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador único del pedido',
  })
  pedidoId: number;

  @ApiProperty({
    enum: EstadoPedido,
    example: EstadoPedido.EN_PREPARACION,
    description: 'Estado actual del pedido',
  })
  estado: EstadoPedido;

  @ApiProperty({
    enum: EstadoPedido,
    isArray: true,
    example: [EstadoPedido.EN_PREPARACION, EstadoPedido.CANCELADO],
    description:
      'Estados a los que el pedido puede pasar desde el estado actual',
  })
  transicionesPermitidas: EstadoPedido[];
}
