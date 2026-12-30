import { ApiProperty } from '@nestjs/swagger';

export class CategoriaResponseDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador único de la categoría',
  })
  id: number;

  @ApiProperty({
    example: 'Mermeladas',
    description: 'Nombre de la categoría',
  })
  nombre: string;

  @ApiProperty({ type: String, nullable: true, maxLength: 500 })
  descripcion: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Ruta pública de la imagen de categoría',
  })
  imagen: string | null;
}
