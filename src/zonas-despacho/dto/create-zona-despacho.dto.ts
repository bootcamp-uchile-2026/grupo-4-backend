import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateZonaDespachoDto {
  @ApiProperty({
    example: 'Santiago Oriente',
    maxLength: 120,
    description: 'Nombre de la zona (único)',
  })
  @Transform(trim)
  @IsString({ message: 'nombre debe ser un texto' })
  @IsNotEmpty({ message: 'nombre no puede estar vacío' })
  @MaxLength(120, { message: 'nombre no puede superar los 120 caracteres' })
  nombre: string;

  @ApiPropertyOptional({
    type: 'array',
    minItems: 1,
    uniqueItems: true,
    items: { type: 'string', minLength: 1, maxLength: 120 },
    example: ['Providencia', 'Las Condes', 'Ñuñoa'],
    description:
      'Comunas que cubre la zona. Una comuna solo puede pertenecer a una zona activa.',
  })
  @IsOptional({ message: 'comunas es opcional' })
  @IsArray({ message: 'comunas debe ser un arreglo' })
  @ArrayNotEmpty({ message: 'comunas no puede estar vacío; omítelo' })
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? (value as unknown[]).map((v) => (typeof v === 'string' ? v.trim() : v))
      : value,
  )
  @ArrayUnique({ message: 'comunas no puede tener valores repetidos' })
  @IsString({ each: true, message: 'Cada comuna debe ser un texto' })
  @IsNotEmpty({ each: true, message: 'Las comunas no pueden estar vacías' })
  @MaxLength(120, {
    each: true,
    message: 'Cada comuna no puede superar los 120 caracteres',
  })
  comunas?: string[];

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'Indica si la zona está activa',
  })
  @IsOptional({ message: 'activa es opcional' })
  @IsBoolean({ message: 'activa debe ser verdadero o falso' })
  activa?: boolean;
}
