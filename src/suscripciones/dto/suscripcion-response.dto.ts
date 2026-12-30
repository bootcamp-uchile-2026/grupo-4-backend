import { ApiProperty } from '@nestjs/swagger';

export class SuscripcionResponseDTO {
  @ApiProperty({
    example: 4,
    minimum: 1,
    maximum: 4294967295,
    description:
      'Productos al mes. Si no se fija, se usa el total de unidades asociadas.',
  })
  productosMes: number;

  @ApiProperty({
    example: 1,
    minimum: 0,
    maximum: 3,
    description: 'Regalos que se eligen al contratar el plan.',
  })
  regalosKit: number;

  @ApiProperty({
    example: 1,
    minimum: 1,
    maximum: 2,
    description: 'Máximo de entregas mensuales.',
  })
  maxEntregas: number;

  @ApiProperty({
    example: 0,
    minimum: 0,
    maximum: 4294967295,
    description:
      'Tope en pesos para un despacho adicional al mes. Cero indica que el plan no incluye este beneficio.',
  })
  topeDespachoExtra: number;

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
    minItems: 0,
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
