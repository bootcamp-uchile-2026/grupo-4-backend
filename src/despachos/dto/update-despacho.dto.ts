import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsPositive } from 'class-validator';
import { EstadoDespacho } from '../enums/estado-despacho.enum';

/** El pedido de un despacho no se puede cambiar una vez creado. */
export class UpdateDespachoDto {
  @ApiPropertyOptional({ example: 1, description: 'Zona de despacho' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'zonaId debe ser un entero' })
  @IsPositive({ message: 'zonaId debe ser mayor que 0' })
  zonaId?: number;

  @ApiPropertyOptional({
    enum: EstadoDespacho,
    example: EstadoDespacho.EN_CAMINO,
    description: 'Estado del despacho',
  })
  @IsOptional()
  @IsEnum(EstadoDespacho, {
    message:
      'estado debe ser PENDIENTE, EN_PREPARACION, EN_CAMINO, ENTREGADO o CANCELADO',
  })
  estado?: EstadoDespacho;
}
