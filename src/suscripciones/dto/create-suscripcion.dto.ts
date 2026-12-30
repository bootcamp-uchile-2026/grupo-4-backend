import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ValidateIf,
  ArrayUnique,
  MaxLength,
  Max,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
} from 'class-validator';

export class CreateSuscripcionDto {
  @ApiPropertyOptional({
    example: 4,
    minimum: 1,
    maximum: 4294967295,
    description:
      'Productos al mes. Si no se fija, se usa el total de unidades asociadas.',
  })
  @ValidateIf((_, valor: unknown) => valor !== undefined)
  @IsInt()
  @Min(1)
  @Max(4294967295)
  productosMes?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 0,
    maximum: 3,
    description: 'Regalos que se eligen al contratar el plan.',
  })
  @ValidateIf((_, valor: unknown) => valor !== undefined)
  @IsInt()
  @Min(0)
  @Max(3)
  regalosKit?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    maximum: 2,
    description: 'Máximo de entregas mensuales.',
  })
  @ValidateIf((_, valor: unknown) => valor !== undefined)
  @IsInt()
  @Min(1)
  @Max(2)
  maxEntregas?: number;

  @ApiPropertyOptional({
    example: 0,
    minimum: 0,
    maximum: 4294967295,
    description:
      'Tope en pesos para un despacho adicional al mes. Cero indica que el plan no incluye este beneficio.',
  })
  @ValidateIf((_, valor: unknown) => valor !== undefined)
  @IsInt()
  @Min(0)
  @Max(4294967295)
  topeDespachoExtra?: number;

  @ApiProperty({
    type: String,
    example: 'Esta caja satisfacerá tus deseos en cuanto a...',
    description: 'Descripción de la suscripción',
  })
  @IsString({ message: 'descripcion debe ser un dato string' })
  @IsNotEmpty({ message: 'descripcion es un valor requerido' })
  descripcion: string;

  @ApiProperty({
    type: String,
    maxLength: 150,
    example: 'Caja Básica - Vinos',
    description: 'Nombre de la suscripción. Debe ser único.',
  })
  @IsString({ message: 'nombre debe ser un dato string' })
  @IsNotEmpty({ message: 'nombre es un valor requerido' })
  @MaxLength(150)
  nombre: string;

  @ApiProperty({
    type: Number,
    example: 19990,
    minimum: 1,
    description: 'Precio mensual de la suscripción',
  })
  @IsInt({ message: 'precio debe ser un número entero' })
  @Min(1, { message: 'precio debe ser mayor o igual a 1' })
  @IsNotEmpty({ message: 'precio es un valor requerido' })
  @Type(() => Number)
  precio: number;

  @ApiProperty({
    type: [Number],
    example: [1, 2],
    minItems: 1,
    description: 'Identificadores de productos, sin repetir',
  })
  @IsArray({ message: 'productosId debe ser una lista de números' })
  @ArrayMinSize(1, { message: 'productosId debe tener como minimo 1 item' })
  @ArrayUnique()
  @Min(1, { each: true })
  @Max(4294967295, { each: true })
  @IsInt({ each: true })
  productosId: number[];
}
