import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Matches } from 'class-validator';

export class LoginAutenticacionDto {
  @ApiProperty({
    format: 'email',
    example: 'juan@example.com',
    description: 'Correo electrónico del usuario',
  })
  @IsEmail({}, { message: 'El correo electrónico no es válido.' })
  email: string;

  @ApiProperty({
    pattern: '\\S',
    example: 'MiPassword123!',
    description: 'Contraseña del usuario',
    writeOnly: true,
  })
  @IsString({ message: 'La contraseña debe ser texto.' })
  @IsNotEmpty({ message: 'La contraseña es obligatoria.' })
  @Matches(/\S/, {
    message: 'La contraseña no puede estar vacía',
  })
  password: string;
}
