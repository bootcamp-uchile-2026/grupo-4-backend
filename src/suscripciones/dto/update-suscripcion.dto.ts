import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { CreateSuscripcionDto } from './create-suscripcion.dto';
import { IsBoolean, ValidateIf } from 'class-validator';

export class UpdateSuscripcionDto extends PartialType(CreateSuscripcionDto, {
  skipNullProperties: false,
}) {
  @ApiPropertyOptional({
    type: Boolean,
    example: true,
    description: 'Estado de la suscripción, activa o deshabilitada.',
  })
  @ValidateIf((_, valor) => valor !== undefined)
  @IsBoolean({ message: 'activa debe ser un valor booleano' })
  activa?: boolean;
}
