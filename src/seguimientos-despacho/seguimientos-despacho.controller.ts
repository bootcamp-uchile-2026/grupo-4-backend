import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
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
import { SeguimientoDespachoResponseDto } from './dto/seguimiento-despacho-response.dto';
import { SeguimientosDespachoService } from './seguimientos-despacho.service';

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
