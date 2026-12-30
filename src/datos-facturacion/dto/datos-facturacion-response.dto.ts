import { ApiProperty } from '@nestjs/swagger';

export class DatosFacturacionResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1, description: 'Pedido al que corresponde' })
  pedidoId: number;

  @ApiProperty({ example: 'Juan Pérez' })
  nombreCompleto: string;

  @ApiProperty({ example: '12.345.678-5', description: 'RUT formateado' })
  rut: string;

  @ApiProperty({
    type: String,
    example: 'Venta al por menor de alimentos',
    nullable: true,
  })
  giro: string | null;

  @ApiProperty({ example: 'Av. Providencia 1234, Santiago' })
  direccion: string;
}
