// dto/historial-pedidos-paginado-response.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { HistorialPedidoResumenResponseDto } from './resumen-response-historial-pedido.dto';

export class HistorialPedidosPaginadoResponseDto {
  @ApiProperty({
    type: () => [HistorialPedidoResumenResponseDto],
    description: 'Pedidos de la página actual',
  })
  data: HistorialPedidoResumenResponseDto[];

  @ApiProperty({ example: 1, minimum: 1, description: 'Página actual' })
  page: number;

  @ApiProperty({ example: 10, minimum: 1, description: 'Pedidos por página' })
  limit: number;

  @ApiProperty({
    example: 25,
    minimum: 0,
    description: 'Total de pedidos que cumplen el filtro',
  })
  total: number;

  @ApiProperty({ example: 3, minimum: 0, description: 'Total de páginas' })
  totalPages: number;
}
