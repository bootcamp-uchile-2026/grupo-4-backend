import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateItemsCarritoDto {
  @ApiProperty({
    example: 2,
    minimum: 1,
    description: 'Identificador único del producto',
  })
  @Type(() => Number)
  @IsInt({ message: 'itemId debe ser un número entero' })
  @IsPositive({ message: 'itemId debe ser mayor que 0' })
  itemId: number;

  @ApiProperty({
    example: 2,
    minimum: 1,
    maximum: 99,
    description: 'Cantidad de unidades del producto a agregar al carrito',
  })
  @Type(() => Number)
  @IsInt({ message: 'cantidad debe ser un número entero' })
  @Min(1, { message: 'cantidad debe ser al menos 1' })
  @Max(99, { message: 'cantidad no puede superar 99' })
  cantidad: number;
}
