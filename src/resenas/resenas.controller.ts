import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  HttpCode,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ResenasService } from './resenas.service';
import { CreateResenaDto } from './dto/create-resena.dto';
import { UpdateResenaDto } from './dto/update-resena.dto';
import {
  AuthGuard,
  type AuthenticatedRequest,
} from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
import { ResenaResponseDto } from './dto/resena-response.dto';
import { ResenaQueryDto } from './dto/resena-query.dto';

@ApiTags('Reseñas')
@Controller('resenas')
export class ResenasController {
  constructor(private readonly resenasService: ResenasService) {}

  @ApiOperation({
    summary: 'Crear reseña',
    description:
      'El cliente autenticado puede escribir una reseña por producto activo incluido en un pedido propio entregado.',
  })
  @ApiResponse({
    status: 201,
    description: 'Reseña creada correctamente.',
    type: ResenaResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos de la reseña no son válidos.',
  })
  @ApiResponse({
    status: 409,
    description: 'Ya existe una reseña con los datos proporcionados.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.CLIENTE)
  @ApiResponse({ status: 401, description: 'Se requiere autenticación.' })
  @ApiResponse({
    status: 403,
    description:
      'Se requiere rol CLIENTE y un pedido propio entregado con ese producto.',
  })
  @ApiResponse({ status: 404, description: 'Producto inexistente o inactivo.' })
  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body() createResenaDto: CreateResenaDto,
  ) {
    return this.resenasService.create(createResenaDto, req.user!.sub);
  }

  @ApiOperation({
    summary: 'Obtener reseñas',
    description: 'Obtiene una lista de reseñas, con filtros opcionales.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de reseñas obtenida correctamente.',
    type: ResenaResponseDto,
    isArray: true,
  })
  @Get()
  findAll(@Query() query: ResenaQueryDto) {
    return this.resenasService.findAll(query);
  }

  @ApiOperation({
    summary: 'Obtener reseña por ID',
    description: 'Obtiene una reseña específica mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la reseña',
  })
  @ApiResponse({
    status: 200,
    description: 'Reseña obtenida correctamente.',
    type: ResenaResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID de la reseña no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Reseña no encontrada.',
  })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.resenasService.findOne(id);
  }

  @ApiOperation({
    summary: 'Modificar reseña',
    description: 'Solo el autor puede cambiar título, detalle o estrellas.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la reseña',
  })
  @ApiResponse({
    status: 200,
    description: 'Reseña modificada correctamente.',
    type: ResenaResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID o los datos de la reseña no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'Reseña no encontrada.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.CLIENTE)
  @ApiResponse({ status: 401, description: 'Se requiere autenticación.' })
  @ApiResponse({
    status: 403,
    description: 'Solo el autor puede modificar la reseña.',
  })
  @Patch(':id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateResenaDto: UpdateResenaDto,
  ) {
    return this.resenasService.update(id, updateResenaDto, req.user!.sub);
  }

  @ApiOperation({
    summary: 'Eliminar reseña',
    description: 'El autor o un administrador pueden eliminar la reseña.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la reseña.',
  })
  @ApiResponse({
    status: 204,
    description: 'Reseña eliminada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID de la reseña no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Reseña no encontrada.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.CLIENTE, RolUsuario.ADMIN)
  @ApiResponse({ status: 401, description: 'Se requiere autenticación.' })
  @ApiResponse({
    status: 403,
    description: 'Solo el autor o un administrador pueden eliminar la reseña.',
  })
  @Delete(':id')
  @HttpCode(204)
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    return this.resenasService.remove(id, req.user!);
  }
}
