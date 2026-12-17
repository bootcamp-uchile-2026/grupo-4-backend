import { ApiProperty } from '@nestjs/swagger';

export class MensajeResponseDto {
  @ApiProperty({
    description: 'Resultado de la operación',
  })
  mensaje: string;
}
