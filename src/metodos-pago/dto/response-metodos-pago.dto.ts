import { ApiProperty } from '@nestjs/swagger';
import { MarcaTarjeta } from '../enum/metodos-pago.enum';

export class MetodoPagoResponseDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador único del método de pago',
  })
  id: number;

  @ApiProperty({
    type: String,
    example: 'Tarjeta personal',
    nullable: true,
    description: 'Nombre de la tarjeta',
  })
  alias: string | null;

  @ApiProperty({
    enum: MarcaTarjeta,
    example: MarcaTarjeta.VISA,
    description: 'Marca de la tarjeta',
  })
  marca: MarcaTarjeta;

  @ApiProperty({
    example: '4242',
    description: 'Últimos 4 dígitos de la tarjeta',
  })
  ultimosCuatro: string;

  @ApiProperty({
    example: 12,
    minimum: 1,
    maximum: 12,
    description: 'Mes de vencimiento',
  })
  mesExpiracion: number;

  @ApiProperty({
    example: 2029,
    description: 'Año de vencimiento',
  })
  anioExpiracion: number;

  @ApiProperty({
    type: String,
    example: 'MARIA GONZALEZ',
    nullable: true,
    description: 'Titular de la tarjeta',
  })
  titular: string | null;

  @ApiProperty({
    example: true,
    description: 'Indica si es la tarjeta predeterminada',
  })
  esPredeterminado: boolean;

  @ApiProperty({
    example: false,
    description: 'Indica si la tarjeta ya está vencida',
  })
  vencida: boolean;
}
