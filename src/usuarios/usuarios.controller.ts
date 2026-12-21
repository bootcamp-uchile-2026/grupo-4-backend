import {
  UploadedFile,
  UseInterceptors,
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  HttpCode,
  UseGuards,
  Req,
} from '@nestjs/common';

import {
  ApiBody,
  ApiConsumes,
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { FileInterceptor } from '@nestjs/platform-express';
import { UsuariosService } from './usuarios.service';
import { CreateUsuarioAdminDto } from './dto/create-usuario-admin.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { UpdateMiPerfilDto } from './dto/update-mi-perfil.dto';
import { UsuarioResponseDto } from './dto/usuarios-response.dto';
import { AsignarRolDto } from './dto/asignar-rol.dto';

import {
  AuthGuard,
  type AuthenticatedRequest,
} from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { RolUsuario } from './enums/rol-usuario.enum';

@ApiTags('Usuarios')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @ApiOperation({
    summary: 'Obtener mi perfil',
    description: 'Obtiene los datos del usuario autenticado.',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil obtenido correctamente.',
    type: UsuarioResponseDto,
  })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  @Roles()
  @Get('me')
  findMe(@Req() req: AuthenticatedRequest): Promise<UsuarioResponseDto> {
    return this.usuariosService.findOne(req.user!.sub);
  }

  @ApiOperation({
    summary: 'Actualizar mi perfil',
    description:
      'Permite al usuario autenticado actualizar su nombre, apellido, teléfono, RUT, fecha de nacimiento y contraseña. Para cambiar password se exige passwordActual.',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil actualizado correctamente.',
    type: UsuarioResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Datos no válidos.' })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  @Roles()
  @Patch('me')
  updateMe(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateMiPerfilDto,
  ): Promise<UsuarioResponseDto> {
    return this.usuariosService.updateMe(req.user!.sub, dto);
  }

  @Roles()
  @Post('me/imagen')
  @UseInterceptors(
    FileInterceptor('imagen', { limits: { fileSize: 1024 * 1024 } }),
  )
  @ApiOperation({ summary: 'Subir o reemplazar mi foto de perfil' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['imagen'],
      properties: {
        imagen: {
          type: 'string',
          format: 'binary',
          description: 'JPG, PNG o WEBP de hasta 1 MB',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    type: UsuarioResponseDto,
    description: 'Perfil actualizado.',
  })
  @ApiResponse({
    status: 400,
    description: 'Falta la foto o el archivo no es válido.',
  })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 413, description: 'La foto supera 1 MB.' })
  subirFoto(
    @Req() req: AuthenticatedRequest,
    @UploadedFile() imagen?: Express.Multer.File,
  ) {
    return this.usuariosService.subirFoto(req.user!.sub, imagen);
  }

  @Roles()
  @Delete('me/imagen')
  @HttpCode(204)
  @ApiOperation({ summary: 'Eliminar mi foto de perfil' })
  @ApiResponse({ status: 204, description: 'Perfil sin foto.' })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  async eliminarFoto(@Req() req: AuthenticatedRequest): Promise<void> {
    await this.usuariosService.cambiarFoto(req.user!.sub, null);
  }

  @ApiOperation({
    summary: 'Obtener usuarios',
    description: 'Obtiene una lista de usuarios.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de usuarios obtenida correctamente.',
    type: UsuarioResponseDto,
    isArray: true,
  })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @Get()
  findAll(): Promise<UsuarioResponseDto[]> {
    return this.usuariosService.findAll();
  }

  @ApiOperation({
    summary: 'Obtener usuario por ID',
    description: 'Obtiene un usuario específico mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del usuario',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuario obtenido correctamente.',
    type: UsuarioResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del usuario no es válido.',
  })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<UsuarioResponseDto> {
    return this.usuariosService.findOne(id);
  }

  @ApiOperation({
    summary: 'Crear usuario',
    description:
      'Permite a un administrador crear usuarios y asignarles un rol.',
  })
  @ApiResponse({
    status: 201,
    description: 'Usuario creado correctamente.',
    type: UsuarioResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Datos no válidos.' })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 409, description: 'El usuario ya existe.' })
  @Post()
  create(@Body() dto: CreateUsuarioAdminDto): Promise<UsuarioResponseDto> {
    return this.usuariosService.createAdmin(dto);
  }

  @ApiOperation({
    summary: 'Actualizar usuario',
    description:
      'ADMIN puede editar datos y asignar un productor disponible a una cuenta PROVEEDOR. Omitir proveedorId conserva el vínculo y null lo retira.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del usuario',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuario actualizado correctamente.',
    type: UsuarioResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Datos no válidos.' })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  @ApiResponse({
    status: 409,
    description:
      'El correo o RUT ya existe o el productor pertenece a otra cuenta.',
  })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUsuarioDto: UpdateUsuarioDto,
  ): Promise<UsuarioResponseDto> {
    return this.usuariosService.update(id, updateUsuarioDto);
  }

  @ApiOperation({
    summary: 'Asignar un rol a un usuario',
    description: 'Permite a un administrador asignar un rol existente.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del usuario',
  })
  @ApiResponse({
    status: 200,
    description: 'Rol asignado correctamente.',
    type: UsuarioResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Datos no válidos.' })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({
    status: 404,
    description: 'Usuario o rol no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'Desvincula al productor antes de cambiar el rol.',
  })
  @Patch(':id/rol')
  asignarRol(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AsignarRolDto,
  ): Promise<UsuarioResponseDto> {
    return this.usuariosService.asignarRol(id, dto.rol);
  }

  @ApiOperation({
    summary: 'Eliminar usuario',
    description: 'Elimina un usuario mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del usuario',
  })
  @ApiResponse({
    status: 204,
    description: 'Usuario eliminado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del usuario no es válido.',
  })
  @ApiResponse({ status: 401, description: 'No autenticado.' })
  @ApiResponse({ status: 403, description: 'Acceso denegado.' })
  @ApiResponse({ status: 404, description: 'Usuario no encontrado.' })
  @HttpCode(204)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.usuariosService.remove(id);
  }
}
