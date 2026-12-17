import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
  OmitType,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import {
  ActorActual,
  TODOS_LOS_ROLES,
} from '../common/decorators/actor.decorator';
import type { Actor } from '../common/decorators/actor.decorator';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import { CreateSeguimientoDespachoDto } from './dto/create-seguimiento-despacho.dto';
import { SeguimientoDespachoQueryDto } from './dto/seguimiento-despacho-query.dto';
import { SeguimientoDespachoResponseDto } from './dto/seguimiento-despacho-response.dto';
import { UpdateSeguimientoDespachoDto } from './dto/update-seguimiento-despacho.dto';
import { SeguimientosDespachoService } from './seguimientos-despacho.service';

@ApiTags('Seguimiento de despacho')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
@Controller('seguimientos-despacho')
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 403, description: 'No tienes permisos.' })
@ApiResponse({
  status: 404,
  description: 'Despacho o seguimiento no encontrado.',
})
export class SeguimientosDespachoController {
  constructor(
    private readonly seguimientosDespachoService: SeguimientosDespachoService,
  ) {}

  @ApiOperation({
    summary: 'Registrar avance de un despacho',
    description:
      'Solo ADMIN. Agrega un avance al seguimiento de un despacho; la fecha la pone el servidor. El despacho y su pedido avanzan al estado que implica el avance.',
  })
  @ApiResponse({
    status: 201,
    description: 'Seguimiento registrado correctamente.',
    type: SeguimientoDespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos del seguimiento no son válidos.',
  })
  @ApiResponse({
    status: 409,
    description:
      'El despacho está cancelado/entregado o su pedido no está confirmado.',
  })
  @Post()
  create(
    @Body() createSeguimientoDespachoDto: CreateSeguimientoDespachoDto,
    @ActorActual() actor: Actor,
  ): Promise<SeguimientoDespachoResponseDto> {
    return this.seguimientosDespachoService.create(
      createSeguimientoDespachoDto,
      actor,
    );
  }

  @ApiOperation({
    summary: 'Obtener seguimientos',
    description:
      'Obtiene los avances registrados, del más antiguo al más nuevo. Se puede filtrar por despacho.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de seguimientos obtenida correctamente.',
    type: SeguimientoDespachoResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 400,
    description: 'Los parámetros de búsqueda no son válidos.',
  })
  @Roles(...TODOS_LOS_ROLES)
  @Get()
  findAll(
    @Query() query: SeguimientoDespachoQueryDto,
    @ActorActual() actor: Actor,
  ): Promise<SeguimientoDespachoResponseDto[]> {
    return this.seguimientosDespachoService.findAll(query, actor);
  }

  @ApiOperation({
    summary: 'Obtener seguimiento por ID',
    description: 'Obtiene un avance del seguimiento mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del seguimiento',
  })
  @ApiResponse({
    status: 200,
    description: 'Seguimiento obtenido correctamente.',
    type: SeguimientoDespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del seguimiento no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Seguimiento no encontrado.',
  })
  @Roles(...TODOS_LOS_ROLES)
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<SeguimientoDespachoResponseDto> {
    return this.seguimientosDespachoService.findOne(id, actor);
  }

  @ApiOperation({
    summary: 'Actualizar seguimiento',
    description:
      'Corrige parcialmente un avance del seguimiento. La fecha no se modifica.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del seguimiento',
  })
  @ApiResponse({
    status: 200,
    description: 'Seguimiento actualizado correctamente.',
    type: SeguimientoDespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID o los datos del seguimiento no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'Seguimiento no encontrado.',
  })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateSeguimientoDespachoDto: UpdateSeguimientoDespachoDto,
    @ActorActual() actor: Actor,
  ): Promise<SeguimientoDespachoResponseDto> {
    return this.seguimientosDespachoService.update(
      id,
      updateSeguimientoDespachoDto,
      actor,
    );
  }

  @ApiOperation({
    summary: 'Eliminar seguimiento',
    description: 'Elimina un avance del seguimiento mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del seguimiento',
  })
  @ApiResponse({
    status: 204,
    description: 'Seguimiento eliminado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del seguimiento no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Seguimiento no encontrado.',
  })
  @HttpCode(204)
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<void> {
    return this.seguimientosDespachoService.remove(id, actor);
  }
}

class AvanceDespachoDto extends OmitType(CreateSeguimientoDespachoDto, [
  'despachoId',
] as const) {}

@ApiTags('Seguimiento de despacho')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 403, description: 'Sin permiso sobre este despacho.' })
@ApiResponse({ status: 404, description: 'Despacho no encontrado.' })
@Controller('despachos/:despachoId/seguimientos')
export class AvancesDespachoController {
  constructor(private readonly servicio: SeguimientosDespachoService) {}

  @Get()
  @Roles(...TODOS_LOS_ROLES)
  @ApiOperation({ summary: 'Listar los avances de un despacho accesible' })
  @ApiResponse({ status: 200, type: [SeguimientoDespachoResponseDto] })
  listar(
    @Param('despachoId', ParseIntPipe) despachoId: number,
    @ActorActual() actor: Actor,
  ) {
    return this.servicio.findAll({ despachoId }, actor);
  }

  @Post()
  @Roles(RolUsuario.ADMIN)
  @ApiOperation({ summary: 'Registrar un avance del despacho como ADMIN' })
  @ApiResponse({ status: 201, type: SeguimientoDespachoResponseDto })
  @ApiResponse({ status: 400, description: 'Datos del avance no válidos.' })
  @ApiResponse({ status: 409, description: 'El despacho ya terminó.' })
  crear(
    @Param('despachoId', ParseIntPipe) despachoId: number,
    @Body() dto: AvanceDespachoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.servicio.create({ ...dto, despachoId }, actor);
  }
}
