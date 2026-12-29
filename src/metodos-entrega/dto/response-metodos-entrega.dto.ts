import { ApiProperty } from '@nestjs/swagger';
import { TipoEntrega } from '../enum/tipos-entrega.enum';
import { TipoConservacion } from '../../productos/enums/tipo-conservacion.enum'; // ajusta la ruta

export class MetodoEntregaResponseDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador único del método de entrega',
  })
  id: number;

  @ApiProperty({
    example: 'Despacho refrigerado',
    description: 'Nombre del método',
  })
  nombre: string;

  @ApiProperty({
    type: String,
    example: 'Entrega en cadena de frío',
    nullable: true,
    description: 'Descripción',
  })
  descripcion: string | null;

  @ApiProperty({
    enum: TipoEntrega,
    example: TipoEntrega.DOMICILIO,
    description: 'Tipo de entrega',
  })
  tipo: TipoEntrega;

  @ApiProperty({
    example: 4990,
    minimum: 0,
    description: 'Costo base del envío',
  })
  costo: number;

  @ApiProperty({
    type: Number,
    example: 50000,
    nullable: true,
    description: 'Subtotal desde el cual el envío es gratis',
  })
  costoGratisDesde: number | null;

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
    enum: TipoConservacion,
    isArray: true,
    description: 'Conservación admitida',
  })
  tiposConservacionPermitidos: TipoConservacion[];

  @ApiProperty({
    type: [String],
    nullable: true,
    example: ['Providencia', 'Las Condes'],
    description: 'Comunas con cobertura (null = todo el país)',
  })
  comunasCobertura: string[] | null;

  @ApiProperty({
    example: true,
    description: 'Indica si el método está disponible',
  })
  activo: boolean;
}
