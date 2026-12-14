import { ApiProperty } from '@nestjs/swagger';
import { RolUsuario } from '../enums/rol-usuario.enum';

export class UsuarioResponseDto {
  @ApiProperty({
    example: 1,
    description: 'Identificador único del usuario',
  })
  id: number;

  @ApiProperty({
    example: 'Ana',
    description: 'Nombre del usuario',
  })
  nombre: string;

  @ApiProperty({
    example: 'Torres',
    description: 'Apellido del usuario',
  })
  apellido: string;

  @ApiProperty({
    example: 'ana.torres@example.com',
    description: 'Correo electrónico del usuario',
  })
  email: string;

  @ApiProperty({
    example: '+56912345678',
    description: 'Número de teléfono del usuario',
  })
  telefono: string | null;

  @ApiProperty({ type: String, nullable: true, example: '12345678-5' })
  rut: string | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    example: '1995-04-18',
  })
  fechaNacimiento: string | null;

  @ApiProperty({
    enum: RolUsuario,
    example: RolUsuario.CLIENTE,
    description: 'Rol del usuario',
  })
  rol: RolUsuario;
}
