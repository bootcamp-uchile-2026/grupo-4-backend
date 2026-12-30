import { ApiProperty } from '@nestjs/swagger';
import { CreatePedidoItemDto } from './create-pedido-item.dto';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsPositive,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePedidoDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Identificador del usuario para quien se crea el pedido',
  })
  @Type(() => Number)
  @IsInt({ message: 'usuarioId debe ser un número entero' })
  @IsPositive({ message: 'usuarioId debe ser mayor que 0' })
  usuarioId: number;

  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Dirección de despacho (debe pertenecer al usuario)',
  })
  @Type(() => Number)
  @IsInt({ message: 'direccionId debe ser un número entero' })
  @IsPositive({ message: 'direccionId debe ser mayor que 0' })
  direccionId: number;

  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'Método de entrega elegido',
  })
  @Type(() => Number)
  @IsInt({ message: 'metodoEntregaId debe ser un número entero' })
  @IsPositive({ message: 'metodoEntregaId debe ser mayor que 0' })
  metodoEntregaId: number;

  @ApiProperty({
    type: () => [CreatePedidoItemDto],
    description: 'Productos incluidos en el pedido',
  })
  @IsArray({ message: 'items debe ser un arreglo' })
  @ArrayNotEmpty({ message: 'el pedido debe incluir al menos un producto' })
  @ValidateNested({ each: true })
  @Type(() => CreatePedidoItemDto)
  items: CreatePedidoItemDto[];
}
