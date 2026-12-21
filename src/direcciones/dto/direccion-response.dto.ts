import { ApiProperty } from '@nestjs/swagger';

export class DireccionResponseDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador único de la dirección',
  })
  id: number;

  @ApiProperty({
    example: 'Av. Providencia',
    description: 'Nombre de la calle',
  })
  calle: string;

  @ApiProperty({
    example: '1234',
    description: 'Número de la dirección',
  })
  numero: string;

  @ApiProperty({
    example: 'Providencia',
    description: 'Comuna de la dirección',
  })
  comuna: string;

  @ApiProperty({
    example: 'Santiago',
    type: String,
    nullable: true,
    description: 'Ciudad de la dirección',
  })
  ciudad: string | null;

  @ApiProperty({
    example: 'Región Metropolitana',
    description: 'Región de la dirección',
  })
  region: string;

  @ApiProperty({
    example: true,
    description: 'Indica si es la dirección predeterminada del usuario',
  })
  esPredeterminado: boolean;
  @ApiProperty({ type: String, nullable: true, example: '402' })
  depto: string | null;

  @ApiProperty({
    example: 'Casa',
    type: String,
    nullable: true,
    description: 'Nombre para identificar esta dirección',
  })
  alias: string | null;

  @ApiProperty({
    example: 'María González',
    type: String,
    nullable: true,
    description: 'Nombre de quien recibe el pedido',
  })
  nombreReceptor: string | null;

  @ApiProperty({
    example: '+56987654321',
    type: String,
    nullable: true,
    description: 'Teléfono de contacto',
  })
  telefono: string | null;

  @ApiProperty({
    example: 'Dejar con conserje. Producto refrigerado.',
    type: String,
    nullable: true,
    description: 'Indicaciones para el repartidor',
  })
  instrucciones: string | null;
}
