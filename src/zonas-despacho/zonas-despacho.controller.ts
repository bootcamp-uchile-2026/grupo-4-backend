import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import { TODOS_LOS_ROLES } from '../common/decorators/actor.decorator';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import { CreateZonaDespachoDto } from './dto/create-zona-despacho.dto';
import { UpdateZonaDespachoDto } from './dto/update-zona-despacho.dto';
import { ZonaDespachoQueryDto } from './dto/zona-despacho-query.dto';
import { ZonaDespachoResponseDto } from './dto/zona-despacho-response.dto';
import { ZonasDespachoService } from './zonas-despacho.service';

@ApiTags('Zonas de despacho')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
@Controller('zonas-despacho')
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 403, description: 'No tienes permisos.' })
export class ZonasDespachoController {
  constructor(private readonly zonasDespachoService: ZonasDespachoService) {}

  @ApiOperation({
    summary: 'Crear zona de despacho',
    description:
      'Solo ADMIN. Crea una zona de despacho; queda activa salvo que se indique lo contrario.',
  })
  @ApiResponse({
    status: 201,
    description: 'Zona de despacho creada correctamente.',
    type: ZonaDespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos de la zona de despacho no son válidos.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Ya existe una zona con ese nombre o una comuna ya pertenece a otra zona activa.',
  })
  @Post()
  create(
    @Body() createZonaDespachoDto: CreateZonaDespachoDto,
  ): Promise<ZonaDespachoResponseDto> {
    return this.zonasDespachoService.create(createZonaDespachoDto);
  }

  @ApiOperation({
    summary: 'Obtener zonas de despacho',
    description:
      'Obtiene la lista de zonas de despacho. Se puede filtrar por estado (activa).',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de zonas de despacho obtenida correctamente.',
    type: ZonaDespachoResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 400,
    description: 'Los parámetros de búsqueda no son válidos.',
  })
  @Roles(...TODOS_LOS_ROLES)
  @Get()
  findAll(
    @Query() query: ZonaDespachoQueryDto,
  ): Promise<ZonaDespachoResponseDto[]> {
    return this.zonasDespachoService.findAll(query);
  }

  @ApiOperation({
    summary: 'Obtener zona de despacho por ID',
    description: 'Obtiene una zona de despacho mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la zona de despacho',
  })
  @ApiResponse({
    status: 200,
    description: 'Zona de despacho obtenida correctamente.',
    type: ZonaDespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID de la zona de despacho no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Zona de despacho no encontrada.',
  })
  @Roles(...TODOS_LOS_ROLES)
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ZonaDespachoResponseDto> {
    return this.zonasDespachoService.findOne(id);
  }

  @ApiOperation({
    summary: 'Actualizar zona de despacho',
    description:
      'Solo ADMIN. Actualiza parcialmente una zona. También permite activarla o deshabilitarla.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la zona de despacho',
  })
  @ApiResponse({
    status: 200,
    description: 'Zona de despacho actualizada correctamente.',
    type: ZonaDespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID o los datos de la zona de despacho no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'Zona de despacho no encontrada.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Ya existe una zona con ese nombre o una comuna ya pertenece a otra zona activa.',
  })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateZonaDespachoDto: UpdateZonaDespachoDto,
  ): Promise<ZonaDespachoResponseDto> {
    return this.zonasDespachoService.update(id, updateZonaDespachoDto);
  }

  @ApiOperation({
    summary: 'Deshabilitar zona de despacho',
    description:
      'Solo ADMIN. Deshabilita una zona de despacho. No se borra: queda con activa en false.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la zona de despacho',
  })
  @ApiResponse({
    status: 200,
    description: 'Zona de despacho deshabilitada correctamente.',
    type: ZonaDespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID de la zona de despacho no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Zona de despacho no encontrada.',
  })
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ZonaDespachoResponseDto> {
    return this.zonasDespachoService.remove(id);
  }
}
