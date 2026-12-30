import { ApiProperty } from '@nestjs/swagger';

export class TiempoEntregaResponseDto {
  @ApiProperty({
    example: 1,
    description: 'Identificador único del tiempo de entrega',
  })
  id: number;

  @ApiProperty({
    example: 1,
    description: 'ID de la zona de despacho a la que aplica el tiempo',
  })
  zonaId: number;

  @ApiProperty({
    example: 1,
    minimum: 0,
    description: 'Días hábiles mínimos que demora la entrega',
  })
  diasMinimo: number;

  @ApiProperty({
    example: 3,
    minimum: 0,
    description: 'Días hábiles máximos que demora la entrega',
  })
  diasMaximo: number;
}
