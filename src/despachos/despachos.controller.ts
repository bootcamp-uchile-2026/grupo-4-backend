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
import { DespachosService } from './despachos.service';
import { CreateDespachoDto } from './dto/create-despacho.dto';
import { DespachoQueryDto } from './dto/despacho-query.dto';
import { DespachoResponseDto } from './dto/despacho-response.dto';
import { UpdateDespachoDto } from './dto/update-despacho.dto';

@ApiTags('Despachos')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
@Controller('despachos')
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 403, description: 'No tienes permisos.' })
export class DespachosController {
  constructor(private readonly despachosService: DespachosService) {}

  @ApiOperation({
    summary: 'Crear despacho',
    description:
      'Solo ADMIN. Crea el despacho de un pedido (normalmente ya lo crea el checkout). Queda PENDIENTE, con código de seguimiento y fecha estimada.',
  })
  @ApiResponse({
    status: 201,
    description: 'Despacho creado correctamente.',
    type: DespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos del despacho no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'El pedido o la zona de despacho no existe.',
  })
  @ApiResponse({
    status: 409,
    description:
      'El pedido ya tiene un despacho, está cancelado/entregado o es de retiro en tienda.',
  })
  @Post()
  create(
    @Body() createDespachoDto: CreateDespachoDto,
    @ActorActual() actor: Actor,
  ): Promise<DespachoResponseDto> {
    return this.despachosService.create(createDespachoDto, actor);
  }

  @ApiOperation({
    summary: 'Obtener despachos',
    description:
      'Obtiene la lista de despachos. Un cliente solo ve los de sus pedidos. Se puede filtrar por pedido y por estado.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de despachos obtenida correctamente.',
    type: DespachoResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 400,
    description: 'Los parámetros de búsqueda no son válidos.',
  })
  @Roles(...TODOS_LOS_ROLES)
  @Get()
  findAll(
    @Query() query: DespachoQueryDto,
    @ActorActual() actor: Actor,
  ): Promise<DespachoResponseDto[]> {
    return this.despachosService.findAll(query, actor);
  }

  @ApiOperation({
    summary: 'Obtener despacho por ID',
    description: 'Obtiene un despacho mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del despacho',
  })
  @ApiResponse({
    status: 200,
    description: 'Despacho obtenido correctamente.',
    type: DespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del despacho no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Despacho no encontrado.',
  })
  @Roles(...TODOS_LOS_ROLES)
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<DespachoResponseDto> {
    return this.despachosService.findOne(id, actor);
  }

  @ApiOperation({
    summary: 'Actualizar despacho',
    description:
      'Solo ADMIN. Cambia la zona o el estado del despacho respetando las transiciones válidas; al avanzar, el pedido avanza con él.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del despacho',
  })
  @ApiResponse({
    status: 200,
    description: 'Despacho actualizado correctamente.',
    type: DespachoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID o los datos del despacho no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'Despacho no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Transición no permitida o el pedido no está confirmado / está cancelado.',
  })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDespachoDto: UpdateDespachoDto,
    @ActorActual() actor: Actor,
  ): Promise<DespachoResponseDto> {
    return this.despachosService.update(id, updateDespachoDto, actor);
  }

  @ApiOperation({
    summary: 'Eliminar despacho',
    description:
      'Solo ADMIN. Elimina un despacho Pendiente o Cancelado sin seguimientos.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del despacho',
  })
  @ApiResponse({
    status: 204,
    description: 'Despacho eliminado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del despacho no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Despacho no encontrado.',
  })
  @ApiResponse({
    status: 409,
    description: 'El despacho ya avanzó o tiene seguimientos.',
  })
  @HttpCode(204)
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<void> {
    return this.despachosService.remove(id, actor);
  }
}
