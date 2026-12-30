import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsPositive } from 'class-validator';

export class ResumenCheckoutDto {
  @ApiPropertyOptional({
    example: 1,
    description:
      'Dirección de despacho; su comuna determina cobertura y plazo del envío',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'direccionId debe ser un número entero' })
  @IsPositive({ message: 'direccionId debe ser mayor que 0' })
  direccionId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Método de entrega a evaluar',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'metodoEntregaId debe ser un número entero' })
  @IsPositive({ message: 'metodoEntregaId debe ser mayor que 0' })
  metodoEntregaId?: number;
}
