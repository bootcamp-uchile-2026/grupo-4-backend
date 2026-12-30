import { ApiProperty } from '@nestjs/swagger';
import { ProductoResponseDto } from './producto-response.dto';

export class ProductosPaginadosDto {
  @ApiProperty({ type: [ProductoResponseDto] })
  productos: ProductoResponseDto[];

  @ApiProperty({
    example: 21,
    description: 'Total de productos que cumplen los filtros',
  })
  total: number;

  @ApiProperty({ example: 1, minimum: 1 })
  pagina: number;

  @ApiProperty({ example: 9, minimum: 1, maximum: 100 })
  limite: number;

  @ApiProperty({ example: 3, minimum: 0 })
  totalPaginas: number;
}
