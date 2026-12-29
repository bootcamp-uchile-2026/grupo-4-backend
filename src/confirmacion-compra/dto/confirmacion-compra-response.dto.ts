import { ApiProperty } from '@nestjs/swagger';

export class ConfirmacionCompraResponseDto {
  @ApiProperty({
    example: 1,
    description: 'Número del pedido confirmado',
  })
  numeroPedido: number;
  @ApiProperty({
    example: 3000,
    minimum: 0,
    description: 'Descuento de suscripción en pesos ya aplicado al despacho.',
  })
  descuentoDespacho: number;

  @ApiProperty({
    example: '¡Gracias por tu compra!',
    description: 'Mensaje principal de confirmación',
  })
  mensaje: string;

  @ApiProperty({
    example: 'Puedes consultar el detalle en tu historial de pedidos.',
    description:
      'Indicación para consultar el pedido. Se conserva el nombre del campo por compatibilidad.',
  })
  detalleEmail: string;

  @ApiProperty({
    example: 'Jueves 22 de diciembre',
    description: 'Fecha estimada de entrega (o de retiro en tienda)',
  })
  entregaEstimada: string;

  @ApiProperty({
    example: 'Av. El Bosque 123, Santiago',
    description: 'Dirección del pedido',
  })
  direccion: string;

  @ApiProperty({
    type: String,
    example: 'LS-000001-A1B2C3',
    nullable: true,
    description: 'Código para seguir el despacho (null en retiro en tienda)',
  })
  codigoSeguimiento: string | null;

  @ApiProperty({
    example: ['Ver mi pedido', 'Volver al inicio'],
    description: 'Acciones de navegación que mostrará el frontend',
    type: [String],
  })
  acciones: string[];
}
