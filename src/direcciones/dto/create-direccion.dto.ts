import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
  MaxLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const opcional = (entrada: { value: unknown }) => {
  const valor = trim(entrada);
  return valor === '' ? null : valor;
};

export class CreateDireccionDto {
  @ApiProperty({
    example: 'Av. Providencia',
    description: 'Nombre de la calle',
    maxLength: 150,
  })
  @Transform(trim) // Elimina espacios en los extremos antes de validar
  @IsString({ message: 'calle debe ser un texto' }) // Validar que sea una cadena de texto
  @IsNotEmpty({ message: 'calle no puede estar vacía' }) // Validar que no esté vacía
  @MaxLength(150, { message: 'calle no puede superar los 150 caracteres' }) // Validar que no supere los 150 caracteres
  calle: string;

  @ApiProperty({
    example: '1234',
    description: 'Número de la dirección',
    maxLength: 20,
  })
  @Transform(trim) // Elimina espacios en los extremos antes de validar
  @IsString({ message: 'numero debe ser un texto' }) // Validar que sea una cadena de texto
  @IsNotEmpty({ message: 'numero no puede estar vacío' }) // Validar que no esté vacío
  @MaxLength(20, { message: 'numero no puede superar los 20 caracteres' }) // Validar que no supere los 20 caracteres
  numero: string;

  @ApiProperty({
    example: 'Providencia',
    description: 'Comuna de la dirección',
    maxLength: 100,
  })
  @Transform(trim) // Elimina espacios en los extremos antes de validar
  @IsString({ message: 'comuna debe ser un texto' }) // Validar que sea una cadena de texto
  @IsNotEmpty({ message: 'comuna no puede estar vacía' }) // Validar que no esté vacía
  @MaxLength(100, { message: 'comuna no puede superar los 100 caracteres' }) // Validar que no supere los 100 caracteres
  comuna: string;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    example: '402',
    maxLength: 30,
    description: 'Departamento u oficina',
  })
  @Transform(opcional)
  @IsOptional()
  @IsString({ message: 'depto debe ser un texto' })
  @MaxLength(30, { message: 'depto no puede superar los 30 caracteres' })
  depto?: string | null;

  @IsOptional()
  @ApiPropertyOptional({
    nullable: true,
    type: String,
    example: 'Santiago',
    description: 'Ciudad de la dirección',
    maxLength: 100,
  })
  @Transform(opcional) // Elimina espacios en los extremos antes de validar
  @IsString({ message: 'ciudad debe ser un texto' }) // Validar que sea una cadena de texto
  @IsNotEmpty({ message: 'ciudad no puede estar vacía' }) // Validar que no esté vacía
  @MaxLength(100, { message: 'ciudad no puede superar los 100 caracteres' }) // Validar que no supere los 100 caracteres
  ciudad?: string | null;

  @ApiProperty({
    example: 'Región Metropolitana',
    description: 'Región de la dirección',
    maxLength: 100,
  })
  @Transform(trim) // Elimina espacios en los extremos antes de validar
  @IsString({ message: 'region debe ser un texto' }) // Validar que sea una cadena de texto
  @IsNotEmpty({ message: 'region no puede estar vacía' }) // Validar que no esté vacía
  @MaxLength(100, { message: 'region no puede superar los 100 caracteres' }) // Validar que no supere los 100 caracteres
  region: string;

  @IsOptional()
  @ApiPropertyOptional({
    nullable: true,
    type: String,
    example: 'Casa',
    description: 'Nombre para identificar esta dirección',
    maxLength: 50,
  })
  @Transform(opcional)
  @IsString({ message: 'alias debe ser un texto' })
  @IsNotEmpty({ message: 'alias no puede estar vacío' })
  @MaxLength(50, { message: 'alias no puede superar los 50 caracteres' })
  alias?: string | null;

  @IsOptional()
  @ApiPropertyOptional({
    nullable: true,
    type: String,
    example: 'María González',
    description: 'Nombre de la persona que recibirá el pedido',
    maxLength: 100,
  })
  @Transform(opcional)
  @IsString({ message: 'nombreReceptor debe ser un texto' })
  @IsNotEmpty({ message: 'nombreReceptor no puede estar vacío' })
  @MaxLength(100, {
    message: 'nombreReceptor no puede superar los 100 caracteres',
  })
  nombreReceptor?: string | null;

  @IsOptional()
  @ApiPropertyOptional({
    nullable: true,
    type: String,
    example: '+56987654321',
    description: 'Teléfono de contacto para la entrega',
    maxLength: 20,
  })
  @Transform(opcional)
  @IsPhoneNumber('CL', {
    message: 'telefono debe ser un número chileno válido',
  })
  @MaxLength(20, { message: 'telefono no puede superar los 20 caracteres' })
  telefono?: string | null;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
    example: 'Dejar con conserje. Producto refrigerado.',
    description: 'Indicaciones para el repartidor',
    maxLength: 255,
  })
  @IsOptional({ message: 'instrucciones es opcional' })
  @Transform(opcional)
  @IsString({ message: 'instrucciones debe ser un texto' })
  @MaxLength(255, {
    message: 'instrucciones no puede superar los 255 caracteres',
  })
  instrucciones?: string | null;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: 'Marca esta dirección como la predeterminada del usuario',
  })
  @IsOptional({ message: 'esPredeterminado es opcional' })
  @IsBoolean({ message: 'esPredeterminado debe ser verdadero o falso' })
  esPredeterminado?: boolean;
}
