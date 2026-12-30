import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsPositive } from 'class-validator';

export class CreateDespachoDto {
  @ApiProperty({ example: 1, description: 'Pedido que se despacha' })
  @Type(() => Number)
  @IsInt({ message: 'pedidoId debe ser un entero' })
  @IsPositive({ message: 'pedidoId debe ser mayor que 0' })
  pedidoId: number;

  @ApiPropertyOptional({
    example: 1,
    description:
      'Zona de despacho. Si se omite, se resuelve por la comuna de la dirección del pedido.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'zonaId debe ser un entero' })
  @IsPositive({ message: 'zonaId debe ser mayor que 0' })
  zonaId?: number;
}
