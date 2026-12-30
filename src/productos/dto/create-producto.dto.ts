import { FichaDto } from './ficha.dto';
import { OmitType, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Max,
  Min,
} from 'class-validator';

import { TipoConservacion } from '../enums/tipo-conservacion.enum';

// Evita convertir un campo vacío del formulario en cero.
function numeroFormulario({ value }: { value: unknown }): unknown {
  if (typeof value !== 'string' || !value.trim()) return value;
  return Number(value);
}

export class CreateProductoDto extends FichaDto {
  @ApiProperty({
    maxLength: 180,
    example: 'Mermelada de frutilla',
    description: 'Nombre del producto',
  })
  @IsString({ message: 'nombre debe ser un texto' })
  @IsNotEmpty({ message: 'nombre no puede estar vacío' })
  @Matches(/\S/, {
    message: 'nombre no puede contener solo espacios',
  })
  @MaxLength(180)
  nombre: string;

  @ApiProperty({
    example: 'Mermelada artesanal elaborada con frutillas.',
    description: 'Descripción del producto',
  })
  @IsString({ message: 'descripcion debe ser un texto' })
  @IsNotEmpty({ message: 'descripcion no puede estar vacía' })
  @Matches(/\S/, {
    message: 'descripcion no puede contener solo espacios',
  })
  descripcion: string;

  @ApiProperty({
    example: 'Frutillas, azúcar, jugo de limón',
    description: 'Ingredientes del producto',
  })
  @IsString({ message: 'ingredientes debe ser un texto' })
  @IsNotEmpty({ message: 'ingredientes no puede estar vacía' })
  @Matches(/\S/, {
    message: 'ingredientes no puede contener solo espacios',
  })
  ingredientes: string;

  @ApiPropertyOptional({
    example: '250 kcal por 100g',
    description: 'Información nutricional del producto',
  })
  @IsOptional()
  @IsString({ message: 'valorNutricional debe ser un texto' })
  @Matches(/\S/, {
    message: 'valorNutricional no puede contener solo espacios',
  })
  valorNutricional?: string;

  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'ID de la categoría del producto',
  })
  @Transform(numeroFormulario)
  @IsInt({ message: 'categoriaId debe ser un número entero' })
  @Min(1, { message: 'categoriaId debe ser un número positivo' })
  categoriaId: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description:
      'ID del proveedor. Obligatorio para ADMIN; se asigna automáticamente para PROVEEDOR.',
  })
  @IsOptional()
  @Transform(numeroFormulario)
  @IsInt({ message: 'proveedorId debe ser un número entero' })
  @Min(1, { message: 'proveedorId debe ser un número positivo' })
  proveedorId?: number;

  @ApiProperty({
    example: 5990,
    minimum: 0,
    description: 'Precio del producto',
  })
  @Transform(numeroFormulario)
  @IsInt({ message: 'precio debe ser un número entero' })
  @Min(0, { message: 'precio debe ser mayor o igual a 0' })
  @Max(9999999999)
  precio: number;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Fecha de vencimiento del producto',
    type: String,
    format: 'date',
  })
  @Type(() => Date)
  @IsOptional()
  @IsDate({
    message: 'fechaVencimiento debe ser una fecha válida',
  })
  fechaVencimiento?: Date;

  @ApiPropertyOptional({
    example: 10,
    minimum: 0,
    maximum: 100,
    description: 'Porcentaje de descuento del producto',
  })
  @Transform(numeroFormulario)
  @IsOptional()
  @IsInt({ message: 'descuento debe ser un número entero' })
  @Min(0, { message: 'descuento debe ser mayor o igual a 0' })
  @Max(100, { message: 'descuento debe ser menor o igual a 100' })
  descuento?: number;

  @ApiProperty({
    enum: TipoConservacion,
    example: TipoConservacion.REFRIGERADO,
    description: 'Tipo de conservación del producto',
  })
  @IsEnum(TipoConservacion, {
    message: `tipoConservacion debe ser uno de: ${Object.values(TipoConservacion).join(', ')}`,
  })
  tipoConservacion: TipoConservacion;

  @ApiPropertyOptional({
    example: false,
    description: 'Solo ADMIN puede destacar productos en la tienda',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean({
    message: 'destacado debe ser un booleano',
  })
  destacado?: boolean;

  @ApiPropertyOptional({
    example: 15,
    minimum: 0,
    default: 0,
    description: 'Unidades iniciales disponibles',
  })
  @Transform(numeroFormulario)
  @IsOptional()
  @IsInt({ message: 'stock debe ser un número entero' })
  @Min(0, { message: 'stock no puede ser negativo' })
  @Max(4294967295)
  stock?: number;

  @ApiPropertyOptional({
    example: 3,
    minimum: 0,
    default: 0,
    description: 'Umbral de stock bajo',
  })
  @Transform(numeroFormulario)
  @IsOptional()
  @IsInt({ message: 'stockMinimo debe ser un número entero' })
  @Min(0, { message: 'stockMinimo no puede ser negativo' })
  @Max(4294967295)
  stockMinimo?: number;
}

export class FormularioProductoDto extends OmitType(CreateProductoDto, [
  'perfilSensorial',
  'acompanamientos',
] as const) {
  @ApiPropertyOptional({
    type: String,
    description: 'Lista en formato JSON',
    example: '[{"nombre":"Intensidad","nivel":4,"texto":"Intensa"}]',
  })
  perfilSensorial?: string;
  @ApiPropertyOptional({
    type: String,
    description: 'Lista en formato JSON',
    example: '["Vino tinto","Membrillo"]',
  })
  acompanamientos?: string;

  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'string', format: 'binary' },
    maxItems: 5,
    description:
      'Hasta 5 imágenes JPG, PNG o WEBP de 1 MB cada una. La primera será la principal.',
  })
  imagenes?: Express.Multer.File[];
}
