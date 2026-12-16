import { ApiProperty } from '@nestjs/swagger';

export class ZonaDespachoResponseDto {
  @ApiProperty({
    example: 1,
    description: 'Identificador único de la zona de despacho',
  })
  id: number;

  @ApiProperty({
    example: 'Santiago Oriente',
    description: 'Nombre de la zona de despacho',
  })
  nombre: string;

  @ApiProperty({
    type: [String],
    example: ['Providencia', 'Las Condes'],
    description: 'Comunas que cubre la zona',
  })
  comunas: string[];

  @ApiProperty({
    example: true,
    description: 'Indica si la zona está activa',
  })
  activa: boolean;
}
