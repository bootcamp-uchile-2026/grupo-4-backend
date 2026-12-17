import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CategoriaQueryDto {
  @ApiPropertyOptional({ example: 'Mermelada' })
  @IsOptional()
  @IsString({ message: 'nombre debe ser texto' })
  nombre?: string;

  @ApiPropertyOptional({
    enum: ['productos'],
    description: 'Ordenar por cantidad de productos activos.',
  })
  @IsOptional()
  @IsIn(['productos'], { message: 'orden debe ser productos' })
  orden?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limite debe ser un entero' })
  @Min(1, { message: 'limite debe ser positivo' })
  @Max(100, { message: 'limite no puede superar 100' })
  limite?: number;
}
