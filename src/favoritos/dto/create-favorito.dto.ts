import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min, Max } from 'class-validator';

export class CreateFavoritoDto {
  @ApiProperty({
    example: 8,
    minimum: 1,
    description: 'ID del producto activo',
  })
  @IsInt({ message: 'productoId debe ser un número entero' })
  @Min(1, { message: 'productoId debe ser positivo' })
  @Max(4294967295, { message: 'productoId supera el máximo permitido' })
  productoId: number;
}
