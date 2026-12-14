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
  @ApiProperty({ example: 'Mermeladas del Valle' })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(150)
  nombre: string;

  @ApiProperty({ example: 'Juan' })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(100)
  nombreResponsable: string;

  @ApiProperty({ example: 'Pérez' })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(100)
  apellido: string;

  @ApiProperty({ example: 'Productor artesanal de mermeladas.' })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  descripcion: string;

  @ApiProperty({ example: 'contacto@mermeladasdelvalle.cl' })
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(190)
  email: string;

  @ApiPropertyOptional({ example: 'Valle del Maipo', maxLength: 150 })
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'origen no puede estar vacío' })
  @MaxLength(150)
  origen?: string;

  @ApiPropertyOptional({ example: 'Paine', maxLength: 100 })
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'comuna no puede estar vacío' })
  @MaxLength(100)
  comuna?: string;

  @ApiPropertyOptional({ example: 'Región Metropolitana', maxLength: 100 })
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'region no puede estar vacío' })
  @MaxLength(100)
  region?: string;

  @ApiProperty({
    example: 'MiPassword123!',
    minLength: 8,
    maxLength: 72,
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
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
