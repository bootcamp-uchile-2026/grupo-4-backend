import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { CreateUsuarioDto } from '../../usuarios/dto/create-usuario.dto';

export class CreateProveedorDto extends PickType(CreateUsuarioDto, [
  'rut',
  'fechaNacimiento',
  'telefono',
] as const) {
  @ApiProperty({ maxLength: 150, example: 'Mermeladas del Valle' })
  @IsString({ message: 'nombre debe ser un texto' })
  @IsNotEmpty({ message: 'nombre no puede estar vacío' })
  @Matches(/\S/, { message: 'nombre no puede contener solo espacios' })
  @MaxLength(150, { message: 'nombre admite hasta 150 caracteres' })
  nombre: string;

  @ApiProperty({ maxLength: 100, example: 'Juan' })
  @IsString({ message: 'nombreResponsable debe ser un texto' })
  @IsNotEmpty({ message: 'nombreResponsable no puede estar vacío' })
  @Matches(/\S/, {
    message: 'nombreResponsable no puede contener solo espacios',
  })
  @MaxLength(100, { message: 'nombreResponsable admite hasta 100 caracteres' })
  nombreResponsable: string;

  @ApiProperty({ maxLength: 100, example: 'Pérez' })
  @IsString({ message: 'apellido debe ser un texto' })
  @IsNotEmpty({ message: 'apellido no puede estar vacío' })
  @Matches(/\S/, { message: 'apellido no puede contener solo espacios' })
  @MaxLength(100, { message: 'apellido admite hasta 100 caracteres' })
  apellido: string;

  @ApiProperty({ example: 'Productor artesanal de mermeladas.' })
  @IsString({ message: 'descripcion debe ser un texto' })
  @IsNotEmpty({ message: 'descripcion no puede estar vacío' })
  @Matches(/\S/, { message: 'descripcion no puede contener solo espacios' })
  descripcion: string;

  @ApiProperty({
    maxLength: 190,
    format: 'email',
    example: 'contacto@mermeladasdelvalle.cl',
  })
  @IsEmail({}, { message: 'email debe ser un correo válido' })
  @IsNotEmpty({ message: 'email no puede estar vacío' })
  @MaxLength(190, { message: 'email admite hasta 190 caracteres' })
  email: string;

  @ApiPropertyOptional({ example: 'Valle del Maipo', maxLength: 150 })
  @IsOptional()
  @IsString({ message: 'origen debe ser un texto' })
  @Matches(/\S/, { message: 'origen no puede estar vacío' })
  @MaxLength(150, { message: 'origen admite hasta 150 caracteres' })
  origen?: string;

  @ApiPropertyOptional({ example: 'Paine', maxLength: 100 })
  @IsOptional()
  @IsString({ message: 'comuna debe ser un texto' })
  @Matches(/\S/, { message: 'comuna no puede estar vacío' })
  @MaxLength(100, { message: 'comuna admite hasta 100 caracteres' })
  comuna?: string;

  @ApiPropertyOptional({ example: 'Región Metropolitana', maxLength: 100 })
  @IsOptional()
  @IsString({ message: 'region debe ser un texto' })
  @Matches(/\S/, { message: 'region no puede estar vacío' })
  @MaxLength(100, { message: 'region admite hasta 100 caracteres' })
  region?: string;

  @ApiProperty({
    example: 'MiPassword123!',
    minLength: 8,
    maxLength: 72,
    writeOnly: true,
  })
  @IsString({ message: 'password debe ser un texto' })
  @MinLength(8, { message: 'password requiere al menos 8 caracteres' })
  @MaxLength(72, { message: 'password admite hasta 72 caracteres' })
  password: string;
}

// Los archivos los recibe Multer, fuera de los campos de texto del DTO.
export class FormularioProveedorDto extends CreateProveedorDto {
  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'string', format: 'binary' },
    maxItems: 5,
    description:
      'Hasta 5 imágenes JPG, PNG o WEBP de 1 MB cada una. La primera será la principal.',
  })
  imagenes?: Express.Multer.File[];
}
