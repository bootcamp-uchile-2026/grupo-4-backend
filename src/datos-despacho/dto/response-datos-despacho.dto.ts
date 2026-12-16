import { ApiProperty } from '@nestjs/swagger';
import { DireccionResponseDto } from '../../direcciones/dto/direccion-response.dto';

export class DatoDespachoResponseDto extends DireccionResponseDto {
  @ApiProperty({
    example: 'Casa',
    nullable: true,
    description: 'Nombre para identificar esta dirección',
  })
  alias: string | null;

  @ApiProperty({
    example: 'María González',
    nullable: true,
    description: 'Nombre de quien recibe el pedido',
  })
  nombreReceptor: string | null;

  @ApiProperty({
    example: '+56987654321',
    nullable: true,
    description: 'Teléfono de contacto',
  })
  telefono: string | null;

  @ApiProperty({
    example: 'Dejar con conserje. Producto refrigerado.',
    nullable: true,
    description: 'Indicaciones para el repartidor',
  })
  instrucciones: string | null;

  @ApiProperty({
    example: false,
    nullable: true,
    description: 'Indica si es la dirección predeterminada',
  })
  esPredeterminado: boolean | null;
}
