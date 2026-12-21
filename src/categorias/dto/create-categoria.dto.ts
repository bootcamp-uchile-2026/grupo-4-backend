import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateCategoriaDto {
  @ApiProperty({
    example: 'Mermeladas',
    description: 'Nombre de la categoría',
    maxLength: 100,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  ) // Eliminar espacios en blanco al inicio y al final
  @IsString({ message: 'nombre debe ser un texto' }) // Validar que sea una cadena de texto
  @IsNotEmpty({ message: 'nombre no puede estar vacío' }) // Validar que no esté vacío
  @MaxLength(100, { message: 'nombre no puede superar los 100 caracteres' }) // Validar que no supere los 100 caracteres
  nombre: string;

  @ApiProperty({
    type: String,
    required: false,
    nullable: true,
    maxLength: 500,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsOptional()
  @IsString({ message: 'descripcion debe ser un texto' })
  @MaxLength(500, {
    message: 'descripcion no puede superar los 500 caracteres',
  })
  descripcion?: string | null;
}
