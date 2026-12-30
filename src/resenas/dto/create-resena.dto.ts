import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateResenaDto {
  @ApiProperty({
    minimum: 1,
    maximum: 4294967295,
    example: 2,
    description: 'Id del producto asociado a la reseña',
  })
  @IsInt({ message: 'productoId debe ser un número entero' })
  @Min(1, { message: 'productoId debe ser mayor o igual a 1' })
  @Max(4294967295, { message: 'productoId supera el máximo permitido.' })
  productoId: number;

  @ApiProperty({
    pattern: '\\S',
    maxLength: 180,
    example: 'El mejor producto de la vida',
    description: 'Título de la reseña',
  })
  @IsString({ message: 'titulo debe ser un texto' })
  @IsNotEmpty({ message: 'titulo no puede estar vacío' })
  @Matches(/\S/, {
    message: 'titulo no puede contener solo espacios',
  })
  @MaxLength(180, { message: 'El título admite hasta 180 caracteres.' })
  titulo: string;

  @ApiPropertyOptional({
    pattern: '\\S',
    type: String,
    nullable: true,
    example: 'Buena textura y sabor natural.',
    description: 'Detalle opcional de la reseña',
  })
  @IsOptional()
  @IsString({ message: 'detalle debe ser un texto' })
  @Matches(/\S/, {
    message: 'detalle no puede contener solo espacios',
  })
  detalle?: string | null;

  @ApiProperty({
    example: 3,
    minimum: 1,
    maximum: 5,
    description: 'Rating asociado a la reseña. De 1 a 5 estrellas.',
  })
  @IsInt({ message: 'estrellas debe ser un número entero' })
  @Min(1, { message: 'estrellas debe ser mayor o igual a 1' })
  @Max(5, { message: 'estrellas debe ser menor o igual a 5' })
  estrellas: number;
}
