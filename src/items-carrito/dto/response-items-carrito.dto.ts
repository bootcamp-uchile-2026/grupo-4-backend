import { ApiProperty } from '@nestjs/swagger';
import { TipoConservacion } from '../../productos/enums/tipo-conservacion.enum';

export class ItemsCarritoResponseDto {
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
    description: 'Precio unitario vigente (con descuento si aplica)',
  })
  unitPrice: number;

  @ApiProperty({
    example: 2,
    minimum: 1,
    description: 'Cantidad de unidades del producto en el carrito',
  })
  cantidad: number;

  @ApiProperty({
    example: 11980,
    minimum: 0,
    description:
      'Subtotal correspondiente al producto (precio unitario × cantidad)',
  })
  subtotal: number;

  @ApiProperty({
    enum: TipoConservacion,
    description:
      'Tipo de conservación del producto (define el tipo de despacho)',
  })
  tipoConservacion: TipoConservacion;
}
