import {
  Controller,
  HttpCode,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { ActorActual } from 'src/common/decorators/actor.decorator';
import type { Actor } from 'src/common/decorators/actor.decorator';
import { DireccionesService } from './direcciones.service';
import { CreateDireccionDto } from './dto/create-direccion.dto';
import { DireccionResponseDto } from './dto/direccion-response.dto';
import { UpdateDireccionDto } from './dto/update-direccion.dto';

@ApiTags('Direcciones')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('direcciones')
@ApiResponse({ status: 401, description: 'No autenticado.' })
export class DireccionesController {
  constructor(private readonly direccionesService: DireccionesService) {}

  @ApiOperation({
    summary: 'Obtener mis direcciones',
    description:
      'Obtiene las direcciones del usuario autenticado; la predeterminada aparece primero.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de direcciones obtenida correctamente.',
    type: DireccionResponseDto,
    isArray: true,
  })
  @Get()
  findAll(@ActorActual() actor: Actor): Promise<DireccionResponseDto[]> {
    return this.direccionesService.findAll(actor.id);
  }

  @ApiOperation({
    summary: 'Obtener dirección por ID',
    description: 'Obtiene una dirección propia mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la dirección',
  })
  @ApiResponse({
    status: 200,
    description: 'Dirección obtenida correctamente.',
    type: DireccionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID de la dirección no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Dirección no encontrada.',
  })
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<DireccionResponseDto> {
    return this.direccionesService.findOne(actor.id, id);
  }

  @ApiOperation({
    summary: 'Crear dirección',
    description:
      'Crea una dirección para el usuario autenticado. La primera dirección queda como predeterminada.',
  })
  @ApiResponse({
    status: 201,
    description: 'Dirección creada correctamente.',
    type: DireccionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos de la dirección no son válidos.',
  })
  @Post()
  create(
    @Body() createDireccionDto: CreateDireccionDto,
    @ActorActual() actor: Actor,
  ): Promise<DireccionResponseDto> {
    return this.direccionesService.create(actor.id, createDireccionDto);
  }

  @ApiOperation({
    summary: 'Actualizar dirección',
    description: 'Actualiza parcialmente los datos de una dirección propia.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la dirección',
  })
  @ApiResponse({
    status: 200,
    description: 'Dirección actualizada correctamente.',
    type: DireccionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID o los datos de la dirección no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'Dirección no encontrada.',
  })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDireccionDto: UpdateDireccionDto,
    @ActorActual() actor: Actor,
  ): Promise<DireccionResponseDto> {
    return this.direccionesService.update(actor.id, id, updateDireccionDto);
  }

  @ApiOperation({
    summary: 'Eliminar dirección',
    description:
      'Elimina una dirección propia. Si ya fue usada en pedidos se archiva (deja de mostrarse) para conservar el historial.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la dirección',
  })
  @ApiResponse({
    status: 204,
    description: 'Dirección eliminada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID de la dirección no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Dirección no encontrada.',
  })
  @ApiResponse({
    status: 409,
    description: 'Dirección asociada a una suscripción vigente.',
  })
  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<void> {
    return this.direccionesService.remove(actor.id, id);
  }
}
