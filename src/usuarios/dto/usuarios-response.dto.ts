import { ApiProperty } from '@nestjs/swagger';
import { RolUsuario } from '../enums/rol-usuario.enum';

export class UsuarioResponseDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description: 'ID del productor gestionado por esta cuenta, si existe.',
  })
  proveedorId: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Ruta pública de la foto de perfil.',
  })
  imagen: string | null;

  @ApiProperty({
    example: 1,
    description: 'Identificador único del usuario',
  })
  id: number;

  @ApiProperty({
    maxLength: 100,
    example: 'Ana',
    description: 'Nombre del usuario',
  })
  nombre: string;

  @ApiProperty({
    maxLength: 100,
    example: 'Torres',
    description: 'Apellido del usuario',
  })
  apellido: string;

  @ApiProperty({
    format: 'email',
    maxLength: 190,
    example: 'ana.torres@example.com',
    description: 'Correo electrónico del usuario',
  })
  email: string;

  @ApiProperty({
    type: String,
    pattern: '^\\+56[29]\\d{8}$',
    nullable: true,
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
