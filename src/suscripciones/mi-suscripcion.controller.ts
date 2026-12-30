import {
  Controller,
  Body,
  Get,
  Post,
  Patch,
  Delete,
  UseGuards,
  HttpCode,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import { ActorActual, type Actor } from '../common/decorators/actor.decorator';
import {
  ContratarDto,
  EditarSuscripcionDto,
  MiSuscripcionDto,
} from './dto/mi-suscripcion.dto';
import { MiSuscripcionService } from './mi-suscripcion.service';

@Controller('usuarios/me/suscripcion')
@ApiTags('Mi suscripción')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(RolUsuario.CLIENTE)
@ApiResponse({ status: 401, description: 'Se requiere autenticación.' })
@ApiResponse({ status: 403, description: 'Solo para clientes.' })
@ApiResponse({
  status: 404,
  description: 'Suscripción o recurso de la cuenta no encontrado.',
})
export class MiSuscripcionController {
  constructor(private readonly servicio: MiSuscripcionService) {}
  @Get()
  @ApiOperation({ summary: 'Consultar mi suscripción vigente' })
  @ApiResponse({ status: 200, type: MiSuscripcionDto })
  consultar(@ActorActual() actor: Actor) {
    return this.servicio.consultar(actor.id);
  }
  @Post()
  @ApiOperation({
    summary: 'Registrar mi suscripción sin procesar cobros ni generar pedidos',
  })
  @ApiResponse({ status: 201, type: MiSuscripcionDto })
  @ApiResponse({
    status: 400,
    description: 'Selección incompatible con el plan.',
  })
  @ApiResponse({
    status: 409,
    description: 'Ya hay una suscripción o el plan está inactivo.',
  })
  crear(@ActorActual() actor: Actor, @Body() dto: ContratarDto) {
    return this.servicio.guardar(actor.id, dto, true);
  }
  @Patch()
  @ApiOperation({
    summary: 'Pausar, reactivar, cambiar el plan o actualizar mis preferencias',
  })
  @ApiResponse({ status: 200, type: MiSuscripcionDto })
  @ApiResponse({
    status: 400,
    description: 'Preferencias o fecha de pausa no válidas.',
  })
  @ApiResponse({ status: 409, description: 'El plan está inactivo.' })
  editar(@ActorActual() actor: Actor, @Body() dto: EditarSuscripcionDto) {
    return this.servicio.guardar(actor.id, dto, false);
  }
  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: 'Cancelar mi suscripción' })
  @ApiResponse({ status: 204, description: 'Suscripción cancelada.' })
  cancelar(@ActorActual() actor: Actor) {
    return this.servicio.cancelar(actor.id);
  }
}
