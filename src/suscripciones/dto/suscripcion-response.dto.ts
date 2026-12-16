import { ApiProperty } from '@nestjs/swagger';

export class SuscripcionResponseDTO {
  @ApiProperty({
    type: Number,
    example: 1,
    description: 'Identificador de suscripción',
  })
  id: number;

  @ApiProperty({
    type: String,
    example: 'Esta caja satisfacerá tus deseos en cuanto a...',
    description: 'Descripción de la suscripción',
  })
  descripcion: string;

  @ApiProperty({
    type: String,
    example: 'Caja Básica - Vinos',
    description: 'Nombre de la suscripción. Debe ser único.',
  })
  nombre: string;

  @ApiProperty({
    type: Number,
    example: 19990,
    minimum: 1,
    description: 'Precio mensual de la suscripción',
  })
  precio: number;

  @ApiProperty({
    type: [Number],
    example: [1, 2],
    minItems: 1,
    description: 'Identificadores de productos, sin repetir',
  })
  productosId: number[];

  @ApiProperty({
    type: Boolean,
    example: true,
    description: 'Estado de actividad en la página de la suscripción',
  })
  activa: boolean;
}
