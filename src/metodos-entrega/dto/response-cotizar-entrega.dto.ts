import { ApiProperty } from '@nestjs/swagger';
import { TipoEntrega } from '../enum/tipos-entrega.enum';

export class MetodoEntregaCotizadoDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador del método de entrega',
  })
  id: number;

  @ApiProperty({
    example: 'Despacho refrigerado',
    description: 'Nombre del método',
  })
  nombre: string;

  @ApiProperty({
    enum: TipoEntrega,
    example: TipoEntrega.DOMICILIO,
    description: 'Tipo de entrega',
  })
  tipo: TipoEntrega;

  @ApiProperty({
    example: 4990,
    minimum: 0,
    description: 'Costo final aplicado (0 si es gratis)',
  })
  costo: number;

  @ApiProperty({
    example: false,
    description: 'Indica si el envío es gratis por el monto de la compra',
  })
  gratis: boolean;

  @ApiProperty({
    example: 1,
    minimum: 0,
    description: 'Días hábiles mínimos estimados',
  })
  diasEstimadosMin: number;

  @ApiProperty({
    example: 3,
    minimum: 0,
    description: 'Días hábiles máximos estimados',
  })
  diasEstimadosMax: number;

  @ApiProperty({
    example: true,
    description: 'Indica si el método sirve para estos productos y esta comuna',
  })
  disponible: boolean;

  @ApiProperty({
    type: String,
    example: null,
    nullable: true,
    description:
      'Motivo por el que el método no está disponible (null si lo está)',
  })
  motivoNoDisponible: string | null;
}

export class CotizacionEntregaResponseDto {
  @ApiProperty({
    example: 11980,
    minimum: 0,
    description: 'Subtotal de los productos cotizados',
  })
  subtotalProductos: number;

  @ApiProperty({
    type: () => [MetodoEntregaCotizadoDto],
    description: 'Métodos evaluados',
  })
  metodos: MetodoEntregaCotizadoDto[];
}
