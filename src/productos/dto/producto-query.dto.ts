import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  ArrayNotEmpty,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  Max,
  IsIn,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TipoConservacion } from '../enums/tipo-conservacion.enum';

const ordenes = [
  'ventas',
  'valoracion',
  'precio_asc',
  'precio_desc',
  'nombre_asc',
  'nombre_desc',
  'recientes',
] as const;

export class ProductoQueryDto {
  @ApiPropertyOptional({
    minimum: 1,
    maximum: 2147483647,
    description: 'Página desde 1. Si solo envías limite, se usa la primera.',
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'pagina debe ser un entero' })
  @Min(1, { message: 'pagina debe ser mayor o igual a 1' })
  @Max(2147483647, { message: 'pagina supera el máximo permitido' })
  pagina?: number;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: 100,
    description: 'Productos por página. Si solo envías pagina, se usan 9.',
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'limite debe ser un entero' })
  @Min(1, { message: 'limite debe ser mayor o igual a 1' })
  @Max(100, { message: 'limite no puede superar 100' })
  limite?: number;

  @ApiPropertyOptional({
    type: String,
    enum: [...ordenes],
    description:
      'Valoración de mayor a menor, precio con descuento, nombre o ID más reciente.',
  })
  @IsOptional()
  @IsIn(ordenes, {
    message: 'orden debe ser uno de los siguientes valores: $constraint1',
  })
  orden?: (typeof ordenes)[number];

  @ApiPropertyOptional({
    description: 'Busca productos cuyo nombre contenga el texto indicado',
    example: 'Mermelada',
  })
  @IsOptional()
  @IsString({
    message: 'nombre debe ser un texto',
  })
  @Matches(/\S/, {
    message: 'nombre no puede contener solo espacios',
  })
  nombre?: string;

  @ApiPropertyOptional({
    type: [Number],
    example: [1, 2],
    description:
      'Repite categoriaId para incluir cualquiera de las categorías seleccionadas. Ejemplo: categoriaId=1&categoriaId=2.',
  })
  @Transform(({ value }: { value: unknown }) => {
    const ids: unknown[] = Array.isArray(value) ? value : [value];
    return [
      ...new Set(
        ids.map((id) =>
          typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : NaN,
        ),
      ),
    ];
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty({ message: 'Indica al menos una categoría' })
  @IsInt({ each: true, message: 'Cada categoriaId debe ser un entero' })
  @Min(1, { each: true, message: 'Cada categoriaId debe ser mayor que cero' })
  @Max(4294967295, {
    each: true,
    message: 'categoriaId supera el máximo permitido',
  })
  categoriaId?: number[];

  @ApiPropertyOptional({
    description: 'ID del proveedor',
    example: 1,
    minimum: 1,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt({
    message: 'proveedorId debe ser un número entero',
  })
  @Min(1, {
    message: 'proveedorId debe ser mayor o igual a 1',
  })
  proveedorId?: number;

  @ApiPropertyOptional({
    description: 'Precio mínimo',
    example: 3000,
    minimum: 0,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt({
    message: 'precioMin debe ser un número entero',
  })
  @Min(0, {
    message: 'precioMin debe ser mayor o igual a 0',
  })
  precioMin?: number;

  @ApiPropertyOptional({
    description: 'Precio máximo',
    example: 10000,
    minimum: 0,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt({
    message: 'precioMax debe ser un número entero',
  })
  @Min(0, {
    message: 'precioMax debe ser mayor o igual a 0',
  })
  precioMax?: number;

  @ApiPropertyOptional({
    description: 'Tipo de conservación',
    enum: TipoConservacion,
    example: TipoConservacion.REFRIGERADO,
  })
  @IsOptional()
  @IsEnum(TipoConservacion, {
    message: `tipoConservacion debe ser uno de: ${Object.values(TipoConservacion).join(', ')}`,
  })
  tipoConservacion?: TipoConservacion;

  @ApiPropertyOptional({
    description: 'Filtrar productos que tienen descuento',
    example: true,
  })
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsOptional()
  @IsBoolean({
    message: 'tieneDescuento debe ser un booleano',
  })
  tieneDescuento?: boolean;

  @ApiPropertyOptional({
    description: 'true para productos con stock y false para agotados',
  })
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsOptional()
  @IsBoolean({ message: 'disponible debe ser true o false' })
  disponible?: boolean;

  @ApiPropertyOptional({ description: 'Filtrar por destacados de la tienda' })
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsOptional()
  @IsBoolean({ message: 'destacado debe ser true o false' })
  destacado?: boolean;
}
