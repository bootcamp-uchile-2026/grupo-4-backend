import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
} from 'src/common/decorators/actor.decorator';
import type { Actor } from 'src/common/decorators/actor.decorator';
import { DatosFacturacionService } from './datos-facturacion.service';
import { CreateDatosFacturacionDto } from './dto/create-datos-facturacion.dto';
import { DatosFacturacionResponseDto } from './dto/datos-facturacion-response.dto';
import { UpdateDatosFacturacionDto } from './dto/update-datos-facturacion.dto';

@ApiTags('Datos de facturación')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(...TODOS_LOS_ROLES)
@Controller('datos-facturacion')
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 404, description: 'Pedido o datos no encontrados.' })
export class DatosFacturacionController {
  constructor(
    private readonly datosFacturacionService: DatosFacturacionService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Ingresar datos de facturación de un pedido',
    description:
      'Asocia datos de facturación a un pedido propio (o de cualquiera si es ADMIN). Se valida el RUT. Normalmente se envían en el checkout; este endpoint permite agregarlos después, mientras el pedido no haya sido despachado.',
  })
  @ApiResponse({
    status: 201,
    description: 'Datos de facturación guardados correctamente.',
    type: DatosFacturacionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos enviados no son válidos (p. ej. RUT incorrecto).',
  })
  @ApiResponse({
    status: 409,
    description:
      'El pedido ya tiene datos de facturación o ya no pueden modificarse.',
  })
  create(
    @Body() dto: CreateDatosFacturacionDto,
    @ActorActual() actor: Actor,
  ): Promise<DatosFacturacionResponseDto> {
    return this.datosFacturacionService.create(dto, actor);
  }

  @Get('pedido/:pedidoId')
  @ApiOperation({
    summary: 'Obtener los datos de facturación de un pedido',
    description: 'Solo el dueño del pedido o un ADMIN.',
  })
  @ApiParam({ name: 'pedidoId', type: Number, example: 1 })
  @ApiResponse({
    status: 200,
    description: 'Datos de facturación obtenidos correctamente.',
    type: DatosFacturacionResponseDto,
  })
  findByPedido(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @ActorActual() actor: Actor,
  ): Promise<DatosFacturacionResponseDto> {
    return this.datosFacturacionService.findByPedido(pedidoId, actor);
  }

  @Patch('pedido/:pedidoId')
  @ApiOperation({
    summary: 'Actualizar los datos de facturación de un pedido',
    description:
      'Actualiza parcialmente los datos mientras el pedido no haya sido despachado.',
  })
  @ApiParam({ name: 'pedidoId', type: Number, example: 1 })
  @ApiResponse({
    status: 200,
    description: 'Datos de facturación actualizados correctamente.',
    type: DatosFacturacionResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Los datos ya no pueden modificarse.',
  })
  update(
    @Param('pedidoId', ParseIntPipe) pedidoId: number,
    @Body() dto: UpdateDatosFacturacionDto,
    @ActorActual() actor: Actor,
  ): Promise<DatosFacturacionResponseDto> {
    return this.datosFacturacionService.update(pedidoId, dto, actor);
  }
}
