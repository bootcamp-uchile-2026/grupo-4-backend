import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsRutChileno } from '../validators/is-rut-chileno.validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateDatosFacturacionDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Pedido al que corresponden los datos de facturación',
  })
  @Type(() => Number)
  @IsInt({ message: 'pedidoId debe ser un número entero' })
  @IsPositive({ message: 'pedidoId debe ser mayor que 0' })
  pedidoId: number;

  @ApiProperty({
    pattern: '\\S',
    example: 'Juan Pérez',
    maxLength: 180,
    description: 'Nombre completo o razón social para la facturación',
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'nombreCompleto no puede estar vacío' })
  @Matches(/\S/)
  @MaxLength(180, { message: 'nombreCompleto no puede superar 180 caracteres' })
  nombreCompleto: string;

  @ApiProperty({
    example: '12.345.678-5',
    description:
      'RUT de quien solicita la facturación (con o sin puntos). Se valida el dígito verificador.',
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'rut no puede estar vacío' })
  @IsRutChileno()
  rut: string;

  @ApiPropertyOptional({
    example: 'Venta al por menor de alimentos',
    maxLength: 180,
    description: 'Giro comercial (opcional, para facturas a empresas)',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(180, { message: 'giro no puede superar 180 caracteres' })
  giro?: string;

  @ApiProperty({
    pattern: '\\S',
    example: 'Av. Providencia 1234, Santiago',
    maxLength: 255,
    description: 'Dirección de facturación',
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'direccion no puede estar vacía' })
  @Matches(/\S/)
  @MaxLength(255, { message: 'direccion no puede superar 255 caracteres' })
  direccion: string;
}
