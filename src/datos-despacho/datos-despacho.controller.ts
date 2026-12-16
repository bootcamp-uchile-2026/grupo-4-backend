import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ParseIntPipe,
  Delete,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiResponse,
} from '@nestjs/swagger';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { ActorActual } from '../common/decorators/actor.decorator';
import type { Actor } from '../common/decorators/actor.decorator';
import { DatosDespachoService } from './datos-despacho.service';
import { CreateDatoDespachoDto } from './dto/create-datos-despacho.dto';
import { UpdateDatosDespachoDto } from './dto/update-datos-despacho.dto';
import { DatoDespachoResponseDto } from './dto/response-datos-despacho.dto';

@ApiTags('Datos de despacho')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('datos-despacho')
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({
  status: 404,
  description: 'Dirección de despacho no encontrada.',
})
export class DatosDespachoController {
  constructor(private readonly datosDespachoService: DatosDespachoService) {}

  @ApiOperation({
    summary: 'Obtener mis direcciones de despacho',
  })
  @ApiOkResponse({
    type: [DatoDespachoResponseDto],
    description: 'Mis direcciones de despacho',
  })
  @Get()
  findAll(@ActorActual() actor: Actor) {
    return this.datosDespachoService.findAll(actor.id);
  }

  @ApiOperation({
    summary: 'Dirección de despacho predeterminada',
  })
  @ApiOkResponse({
    type: DatoDespachoResponseDto,
    description: 'Dirección de despacho predeterminada',
  })
  @Get('predeterminada')
  findPredeterminada(@ActorActual() actor: Actor) {
    return this.datosDespachoService.findPredeterminada(actor.id);
  }

  @ApiOperation({
    summary: 'Dirección de despacho por ID',
  })
  @ApiOkResponse({
    type: DatoDespachoResponseDto,
    description: 'Dirección de despacho por ID',
  })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @ActorActual() actor: Actor) {
    return this.datosDespachoService.findOne(actor.id, id);
  }

  @ApiOperation({
    summary: 'Crear nueva dirección de despacho',
  })
  @ApiCreatedResponse({
    type: DatoDespachoResponseDto,
    description: 'Nueva dirección de despacho creada',
  })
  @Post()
  create(
    @Body() createDatosDespachoDto: CreateDatoDespachoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.datosDespachoService.create(actor.id, createDatosDespachoDto);
  }

  // Ruta fija antes de PATCH(':id')
  @ApiOperation({
    summary: 'Actualizar dirección de despacho predeterminada',
  })
  @ApiOkResponse({
    type: DatoDespachoResponseDto,
    description: 'Dirección de despacho predeterminada actualizada',
  })
  @Patch('predeterminada')
  updatePredeterminada(
    @Body() updateDatosDespachoDto: UpdateDatosDespachoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.datosDespachoService.updatePredeterminada(
      actor.id,
      updateDatosDespachoDto,
    );
  }

  @ApiOperation({
    summary: 'Actualizar dirección de despacho por ID',
  })
  @ApiOkResponse({
    type: DatoDespachoResponseDto,
    description: 'Dirección de despacho actualizada',
  })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDatosDespachoDto: UpdateDatosDespachoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.datosDespachoService.update(
      actor.id,
      id,
      updateDatosDespachoDto,
    );
  }

  @ApiOperation({
    summary: 'Eliminar dirección de despacho por ID',
  })
  @ApiOkResponse({
    type: DatoDespachoResponseDto,
    description: 'Dirección de despacho eliminada',
  })
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @ActorActual() actor: Actor) {
    return this.datosDespachoService.remove(actor.id, id);
  }
}
