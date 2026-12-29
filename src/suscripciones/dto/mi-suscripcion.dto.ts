import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsDateString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  IsString,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { SuscripcionResponseDTO } from './suscripcion-response.dto';

export class ContratarDto {
  @ApiProperty({ minimum: 1, example: 1 })
  @IsInt()
  @Min(1)
  @Max(4294967295)
  planId: number;
  @ApiProperty({ minimum: 1, example: 1 })
  @IsInt()
  @Min(1)
  @Max(4294967295)
  direccionId: number;
  @ApiProperty({ minimum: 1, example: 1 })
  @IsInt()
  @Min(1)
  @Max(4294967295)
  metodoPagoId: number;
  @ApiProperty({ enum: ['picnic', 'casa'] })
  @IsIn(['picnic', 'casa'], { message: 'El estilo debe ser picnic o casa.' })
  estiloKit: string;
  @ApiProperty({
    type: 'array',
    uniqueItems: true,
    items: { type: 'string', maxLength: 100, pattern: '\\S' },
    maxItems: 3,
    example: ['Manta'],
    description: 'Nombres de los regalos elegidos para el kit.',
  })
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? value.map((v: unknown) => (typeof v === 'string' ? v.trim() : v))
      : value,
  )
  @IsArray()
  @ArrayMaxSize(3)
  @ArrayUnique()
  @IsString({ each: true })
  @Matches(/\S/, { each: true })
  @MaxLength(100, { each: true })
  regalos: string[];
  @ApiProperty({
    type: 'array',
    uniqueItems: true,
    items: { type: 'integer', minimum: 1, maximum: 31 },
    minItems: 1,
    maxItems: 2,
    example: [10],
    description: 'Uno o dos días del mes entre 1 y 31, según el plan.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(2)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(31, { each: true })
  diasEntrega: number[];
}

export class EditarSuscripcionDto extends PartialType(ContratarDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({ enum: ['activa', 'pausada'] })
  @ValidateIf((_, v: unknown) => v !== undefined)
  @IsIn(['activa', 'pausada'])
  estado?: string;
  @ApiPropertyOptional({
    format: 'date',
    pattern: '^\\d{4}-\\d{2}-\\d{2}$',
    description: 'Primer día de reactivación en Chile. Se requiere al pausar.',
  })
  @ValidateIf((_, v: unknown) => v !== undefined)
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  pausaHasta?: string;
}

export class MiSuscripcionDto {
  @ApiProperty() id: number;
  @ApiProperty({ type: SuscripcionResponseDTO }) plan: SuscripcionResponseDTO;
  @ApiProperty({ enum: ['activa', 'pausada'] }) estado: string;
  @ApiProperty({ type: String, format: 'date' }) fechaInicio: string;
  @ApiProperty({ type: String, nullable: true, format: 'date' }) pausaHasta:
    string | null;
  @ApiProperty({ type: Number, nullable: true }) direccionId: number | null;
  @ApiProperty({ type: Number, nullable: true }) metodoPagoId: number | null;
  @ApiProperty({ type: String, nullable: true }) estiloKit: string | null;
  @ApiProperty({ type: [String] }) regalos: string[];
  @ApiProperty({ type: [Number] }) diasEntrega: number[];
  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date',
    description: 'Fecha estimada.',
  })
  proximaEntrega: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date',
    description: 'Fecha estimada. No se cobra automáticamente.',
  })
  proximoCobro: string | null;
}
