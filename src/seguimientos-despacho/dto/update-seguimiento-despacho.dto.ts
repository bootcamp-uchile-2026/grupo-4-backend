import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { EstadoSeguimiento } from '../enums/estado-seguimiento.enum';

/** Un avance no puede cambiarse de despacho: solo corregirse. */
export class UpdateSeguimientoDespachoDto {
  @ApiPropertyOptional({
    enum: EstadoSeguimiento,
    example: EstadoSeguimiento.EN_REPARTO,
    description: 'Estado en que quedó el despacho con este avance',
  })
  @IsOptional()
  @IsEnum(EstadoSeguimiento, {
    message:
      'estado debe ser EN_PREPARACION, DESPACHADO, EN_TRANSITO, EN_REPARTO, ENTREGADO o ENTREGA_FALLIDA',
  })
  estado?: EstadoSeguimiento;

  @ApiPropertyOptional({
    example: 'El repartidor está a pocas cuadras.',
    description: 'Detalle del avance del despacho',
  })
  @IsOptional()
  @IsString({ message: 'descripcion debe ser un texto' })
  @Matches(/\S/, { message: 'descripcion no puede contener solo espacios' })
  descripcion?: string;
}
