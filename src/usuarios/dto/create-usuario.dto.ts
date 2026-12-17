import { Transform } from 'class-transformer';
import {
  normalizarRut,
  RutValido,
  FechaNacimientoValida,
} from './datos-personales';
import { ApiProperty } from '@nestjs/swagger';
import {
  Validate,
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUsuarioDto {
  @ApiProperty({
    maxLength: 100,
    example: 'Ana',
    description: 'Nombre del usuario',
  })
  @IsString({ message: 'nombre debe ser un texto' })
  @IsNotEmpty({ message: 'nombre no puede estar vacío' })
  @Matches(/\S/, {
    message: 'nombre no puede contener solo espacios',
  })
  @MaxLength(100, {
    message: 'nombre no puede superar los 100 caracteres',
  })
  nombre: string;

  @ApiProperty({
    maxLength: 100,
    example: 'Torres',
    description: 'Apellido del usuario',
  })
  @IsString({ message: 'apellido debe ser un texto' })
  @IsNotEmpty({ message: 'apellido no puede estar vacío' })
  @Matches(/\S/, {
    message: 'apellido no puede contener solo espacios',
  })
  @MaxLength(100, {
    message: 'apellido no puede superar los 100 caracteres',
  })
  apellido: string;

  @ApiProperty({
    format: 'email',
    maxLength: 190,
    example: 'ana.torres@example.com',
    description: 'Correo electrónico del usuario',
  })
  @IsEmail({}, { message: 'email debe ser un correo electrónico válido' })
  @IsNotEmpty({ message: 'email no puede estar vacío' })
  @MaxLength(190, {
    message: 'email no puede superar los 190 caracteres',
  })
  email: string;

  @ApiProperty({
    type: String,
    pattern: '^\\+56[29]\\d{8}$',
    example: '+56912345678',
    description: 'Teléfono +562 o +569 seguido de ocho dígitos',
  })
  @IsString({ message: 'telefono debe ser un texto' })
  @IsNotEmpty({ message: 'telefono no puede estar vacío' })
  @Matches(/^\+56[29]\d{8}$/, {
    message:
      'telefono debe tener un formato válido de teléfono chileno (+569XXXXXXXX o +562XXXXXXXX)',
  })
  telefono: string;

  @ApiProperty({
    type: String,
    example: '12345678-5',
    description:
      'RUT chileno con dígito verificador, con o sin puntos y guion.',
  })
  @IsNotEmpty({ message: 'El RUT es obligatorio.' })
  @Transform(({ value }) => normalizarRut(value))
  @Validate(RutValido, {
    message: 'El RUT o su dígito verificador no es válido.',
  })
  rut: string;

  @ApiProperty({
    type: String,
    format: 'date',
    example: '1995-04-18',
  })
  @IsNotEmpty({ message: 'La fecha de nacimiento es obligatoria.' })
  @Validate(FechaNacimientoValida, {
    message:
      'La fecha de nacimiento debe ser válida, tener formato AAAA-MM-DD y no ser futura.',
  })
  fechaNacimiento: string;

  @ApiProperty({
    example: 'MiPassword123!',
    description: 'Contraseña del usuario',
    writeOnly: true,
    minLength: 8,
    maxLength: 72,
  })
  @IsString({ message: 'password debe ser un texto' })
  @IsNotEmpty({ message: 'password no puede estar vacío' })
  @MinLength(8, {
    message: 'password debe tener al menos 8 caracteres',
  })
  @MaxLength(72, {
    message: 'password no puede superar los 72 caracteres',
  })
  password: string;
}
