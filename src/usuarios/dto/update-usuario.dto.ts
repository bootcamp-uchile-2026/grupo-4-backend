import { IsInt, IsOptional, Min, Max } from 'class-validator';
import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { CreateUsuarioDto } from './create-usuario.dto';

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: 1,
    maximum: 4294967295,
    description:
      'Solo ADMIN. Asocia una cuenta PROVEEDOR con un productor libre. Envía null para desvincular.',
  })
  @IsOptional()
  @IsInt({ message: 'proveedorId debe ser entero' })
  @Min(1, { message: 'proveedorId debe ser positivo' })
  @Max(4294967295, { message: 'proveedorId supera el máximo permitido' })
  proveedorId?: number | null;
}
