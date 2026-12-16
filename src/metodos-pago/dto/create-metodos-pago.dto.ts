import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateMetodoPagoDto {
  @ApiProperty({
    example: 'tok_eyJ2IjoxLC4uLn0.mK3Qx...',
    description:
      'Token temporal obtenido en POST /tarjetas. Nunca envíes el número de la tarjeta ni el CVV.',
    maxLength: 1000,
  })
  @IsString({ message: 'tokenPasarela debe ser un texto' })
  @IsNotEmpty({ message: 'tokenPasarela es obligatorio' })
  @MaxLength(1000, {
    message: 'tokenPasarela no puede superar los 1000 caracteres',
  })
  tokenPasarela: string;

  @ApiPropertyOptional({
    example: 'Tarjeta personal',
    description: 'Nombre para identificar la tarjeta',
    maxLength: 50,
  })
  @IsOptional({ message: 'alias es opcional' })
  @Transform(trim)
  @IsString({ message: 'alias debe ser un texto' })
  @IsNotEmpty({ message: 'alias no puede estar vacío' })
  @MaxLength(50, { message: 'alias no puede superar los 50 caracteres' })
  alias?: string;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: 'Marca esta tarjeta como la predeterminada',
  })
  @IsOptional({ message: 'esPredeterminado es opcional' })
  @IsBoolean({ message: 'esPredeterminado debe ser verdadero o falso' })
  esPredeterminado?: boolean;
}
