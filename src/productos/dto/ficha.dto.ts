import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { plainToInstance, Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { BadRequestException } from '@nestjs/common';

const recortar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const opcional = (dato: { value: unknown }) => {
  const v = recortar(dato);
  return v === '' ? null : v;
};

export class AtributoSensorialDto {
  @ApiProperty({ maxLength: 80, example: 'Intensidad' })
  @Transform(recortar)
  @IsString({ message: 'nombre debe ser texto' })
  @IsNotEmpty({ message: 'Indica el nombre del atributo' })
  @MaxLength(80, { message: 'nombre admite hasta 80 caracteres' })
  nombre: string;

  @ApiProperty({ minimum: 1, maximum: 5, example: 4 })
  @IsInt({ message: 'nivel debe ser entero' })
  @Min(1, { message: 'El nivel mínimo es 1' })
  @Max(5, { message: 'El nivel máximo es 5' })
  nivel: number;

  @ApiProperty({ maxLength: 180, example: 'Intensa' })
  @Transform(recortar)
  @IsString({ message: 'texto debe ser una descripción' })
  @IsNotEmpty({ message: 'Indica el texto del atributo' })
  @MaxLength(180, { message: 'texto admite hasta 180 caracteres' })
  texto: string;
}

function lista(value: unknown, campo: string): unknown[] {
  let datos: unknown = value;
  if (typeof value === 'string') {
    if (!value.trim()) return [];
    try {
      datos = JSON.parse(value) as unknown;
    } catch {
      throw new BadRequestException(campo + ' debe ser una lista JSON válida');
    }
  }
  if (!Array.isArray(datos))
    throw new BadRequestException(campo + ' debe ser una lista');
  return datos as unknown[];
}

export class FichaDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 60,
    example: 'DP-0912',
  })
  @Transform(opcional)
  @IsOptional()
  @IsString({ message: 'lote debe ser texto' })
  @MaxLength(60, { message: 'lote admite hasta 60 caracteres' })
  lote?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    example: '2026-01-15',
  })
  @Transform(opcional)
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'fechaElaboracion debe tener formato AAAA-MM-DD',
  })
  @IsDateString(
    { strict: true },
    { message: 'fechaElaboracion debe ser una fecha válida' },
  )
  fechaElaboracion?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 80,
    example: '250 g',
  })
  @Transform(opcional)
  @IsOptional()
  @IsString({ message: 'formato debe ser texto' })
  @MaxLength(80, { message: 'formato admite hasta 80 caracteres' })
  formato?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    example: 'Leche de vaca',
  })
  @Transform(opcional)
  @IsOptional()
  @IsString({ message: 'nota debe ser texto' })
  @MaxLength(500, { message: 'nota admite hasta 500 caracteres' })
  nota?: string | null;

  @ApiPropertyOptional({ type: [AtributoSensorialDto], maxItems: 50 })
  @ValidateIf((_, v) => v !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    lista(value, 'perfilSensorial').map((v) =>
      plainToInstance(AtributoSensorialDto, v),
    ),
  )
  @IsArray()
  @ArrayMaxSize(50, { message: 'Se admiten hasta 50 atributos' })
  @IsObject({ each: true, message: 'Cada atributo debe ser un objeto' })
  @ValidateNested({ each: true })
  perfilSensorial?: AtributoSensorialDto[];

  @ApiPropertyOptional({
    type: [String],
    maxItems: 50,
    example: ['Membrillo', 'Vino tinto'],
  })
  @ValidateIf((_, v) => v !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    lista(value, 'acompanamientos').map((v) => recortar({ value: v })),
  )
  @IsArray()
  @ArrayMaxSize(50, { message: 'Se admiten hasta 50 acompañamientos' })
  @IsString({ each: true, message: 'Cada acompañamiento debe ser texto' })
  @IsNotEmpty({
    each: true,
    message: 'Los acompañamientos no pueden estar vacíos',
  })
  @MaxLength(120, {
    each: true,
    message: 'Cada acompañamiento admite hasta 120 caracteres',
  })
  acompanamientos?: string[];
}
