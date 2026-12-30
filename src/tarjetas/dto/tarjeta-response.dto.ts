import { ApiProperty } from '@nestjs/swagger';
import { MarcaTarjeta } from '../../metodos-pago/enum/metodos-pago.enum';

export class TarjetaResponseDto {
  @ApiProperty({
    description: 'Nombre del titular de la tarjeta',
    example: 'JUAN PEREZ',
  })
  nombre: string;

  @ApiProperty({
    description: 'Últimos cuatro dígitos de la tarjeta',
    example: '4242',
  })
  ultimosDigitos: string;

  @ApiProperty({
    enum: MarcaTarjeta,
    description: 'Marca detectada de la tarjeta',
    example: MarcaTarjeta.VISA,
  })
  marca: MarcaTarjeta;

  @ApiProperty({ description: 'Mes de vencimiento', example: 12 })
  mesExpiracion: number;

  @ApiProperty({ description: 'Año de vencimiento', example: 2030 })
  anioExpiracion: number;

  @ApiProperty({
    description:
      'Token temporal de la pasarela. Envíalo en POST /metodos-pago (campo tokenPasarela) para guardar la tarjeta.',
    example: 'tok_eyJ2IjoxLC4uLn0.mK3Qx...',
  })
  tokenPasarela: string;

  @ApiProperty({
    description: 'Fecha y hora en que expira el token',
    example: '2026-12-13T15:30:00.000Z',
    type: String,
    format: 'date-time',
  })
  tokenExpiraEn: Date;

  @ApiProperty({
    description: 'Resultado del procesamiento',
    example: 'Tarjeta procesada correctamente (simulación)',
  })
  mensaje: string;
}
