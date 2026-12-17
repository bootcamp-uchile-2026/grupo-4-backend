import { IsString, IsNotEmpty, ValidateIf } from 'class-validator';
import { ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { UpdateUsuarioDto } from './update-usuario.dto';

export class UpdateMiPerfilDto extends PickType(UpdateUsuarioDto, [
  'nombre',
  'apellido',
  'telefono',
  'rut',
  'fechaNacimiento',
  'password',
] as const) {
  @ApiPropertyOptional({
    writeOnly: true,
    description:
      'Obligatoria al enviar password. Se omite en los demás cambios.',
  })
  @ValidateIf(
    (dto: UpdateMiPerfilDto) =>
      dto.password !== undefined || dto.passwordActual !== undefined,
  )
  @IsString({ message: 'La contraseña actual debe ser texto.' })
  @IsNotEmpty({ message: 'Debes indicar la contraseña actual.' })
  passwordActual?: string;
}
