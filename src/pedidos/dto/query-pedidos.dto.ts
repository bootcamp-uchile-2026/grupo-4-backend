import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  Max,
  Min,
} from 'class-validator';
import { EstadoPedido } from '../enums/estado-pedido.enum';

export class PedidosQueryDto {
  @ApiPropertyOptional({
    enum: EstadoPedido,
    description: 'Filtra por estado del pedido',
  })
  @IsOptional()
  @IsEnum(EstadoPedido, {
    message: `estado debe ser uno de: ${Object.values(EstadoPedido).join(', ')}`,
  })
  estado?: EstadoPedido;

  @ApiPropertyOptional({
    example: 1,
    description: 'Filtra por usuario (solo ADMIN; para un cliente se ignora)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'usuarioId debe ser un número entero' })
  @IsPositive({ message: 'usuarioId debe ser mayor que 0' })
  usuarioId?: number;

  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page debe ser un número entero' })
  @Min(1, { message: 'page debe ser al menos 1' })
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit debe ser un número entero' })
  @Min(1, { message: 'limit debe ser al menos 1' })
  @Max(100, { message: 'limit no puede superar 100' })
  limit?: number = 20;
}
