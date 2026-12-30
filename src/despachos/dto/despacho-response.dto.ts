import { ApiProperty } from '@nestjs/swagger';
import { EstadoDespacho } from '../enums/estado-despacho.enum';

export class DespachoResponseDto {
  @ApiProperty({
    example: 1,
    description: 'Identificador único del despacho',
  })
  id: number;

  @ApiProperty({
    example: 1,
    description: 'ID del pedido que se despacha',
  })
  pedidoId: number;

  @ApiProperty({
    type: Number,
    example: 1,
    nullable: true,
    description: 'ID de la zona de despacho',
  })
  zonaId: number | null;

  @ApiProperty({
    enum: EstadoDespacho,
    example: EstadoDespacho.PENDIENTE,
    description: 'Estado del despacho',
  })
  estado: EstadoDespacho;

  @ApiProperty({
    type: String,
    example: 'LS-000012-A1B2C3',
    nullable: true,
    description: 'Código para seguir el despacho',
  })
  codigoSeguimiento: string | null;

  @ApiProperty({
    type: String,
    example: '2026-12-22',
    nullable: true,
    description: 'Fecha estimada de entrega (YYYY-MM-DD)',
  })
  fechaEstimadaEntrega: string | null;
}
