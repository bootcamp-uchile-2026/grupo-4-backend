import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsPositive } from 'class-validator';

export class TiempoEntregaQueryDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Filtrar tiempos de entrega por ID de la zona de despacho',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'zonaId debe ser un número entero' })
  @IsPositive({ message: 'zonaId debe ser mayor que 0' })
  zonaId?: number;
}
