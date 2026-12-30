import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsPositive, Max, Min } from 'class-validator';

export class CreateTiempoEntregaDto {
  @ApiProperty({
    example: 1,
    minimum: 1,
    description: 'ID de la zona de despacho a la que aplica el tiempo',
  })
  @Type(() => Number)
  @IsInt({ message: 'zonaId debe ser un número entero' })
  @IsPositive({ message: 'zonaId debe ser mayor que 0' })
  zonaId: number;

  @ApiProperty({
    example: 1,
    minimum: 0,
    maximum: 60,
    description:
      'Días hábiles mínimos que demora la entrega. 0 es entrega el mismo día.',
  })
  @Type(() => Number)
  @IsInt({ message: 'diasMinimo debe ser un número entero' })
  @Min(0, { message: 'diasMinimo debe ser mayor o igual a 0' })
  @Max(60, { message: 'diasMinimo no puede superar 60' })
  diasMinimo: number;

  @ApiProperty({
    example: 3,
    minimum: 0,
    maximum: 60,
    description:
      'Días hábiles máximos que demora la entrega. No puede ser menor que diasMinimo.',
  })
  @Type(() => Number)
  @IsInt({ message: 'diasMaximo debe ser un número entero' })
  @Min(0, { message: 'diasMaximo debe ser mayor o igual a 0' })
  @Max(60, { message: 'diasMaximo no puede superar 60' })
  diasMaximo: number;
}
