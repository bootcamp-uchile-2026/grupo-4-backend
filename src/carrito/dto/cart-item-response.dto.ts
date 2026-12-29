import { ApiProperty } from '@nestjs/swagger';

export class CartItemResponseDto {
  @ApiProperty({
    example: 2,
    minimum: 1,
    description: 'Identificador único del producto',
  })
  itemId: number;

  @ApiProperty({
    example: 'Mermelada de frutilla',
    description: 'Nombre del producto',
  })
  itemName: string;

  @ApiProperty({
    example: 5990,
    minimum: 0,
    description: 'Precio unitario del producto',
  })
  unitPrice: number;

  @ApiProperty({
    example: 2,
    minimum: 1,
    description: 'Cantidad de unidades del producto',
  })
  cantidad: number;

  @ApiProperty({
    example: 11980,
    minimum: 0,
    description: 'Subtotal correspondiente al producto',
  })
  subtotal: number;

  @ApiProperty({
    example: 12,
    minimum: 0,
    description: 'Unidades disponibles actualmente en stock',
  })
  stockDisponible: number;

  @ApiProperty({
    example: true,
    description:
      'false si el producto ya no se puede comprar en esta cantidad (inactivo, vencido o sin stock suficiente); el checkout lo rechazará',
  })
  disponible: boolean;
}
