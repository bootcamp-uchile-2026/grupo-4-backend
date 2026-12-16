import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

/** Solo se cambia la cantidad; el producto lo identifica la ruta. */
export class UpdateItemsCarritoDto {
  @ApiProperty({
    example: 5,
    minimum: 1,
    maximum: 99,
    description: 'Nueva cantidad de unidades del producto en el carrito',
  })
  @Type(() => Number)
  @IsInt({ message: 'quantity debe ser un número entero' })
  @Min(1, { message: 'quantity debe ser al menos 1' })
  @Max(99, { message: 'quantity no puede superar 99' })
  quantity: number;
}
