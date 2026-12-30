import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ParseIntPipe,
  Delete,
  HttpCode,
  UseGuards,
} from '@nestjs/common';
import { MetodosPagoService } from './metodos-pago.service';
import { CreateMetodoPagoDto } from './dto/create-metodos-pago.dto';
import { UpdateMetodoPagoDto } from './dto/update-metodos-pago.dto';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { ActorActual } from '../common/decorators/actor.decorator';
import type { Actor } from '../common/decorators/actor.decorator';
import { MetodoPagoResponseDto } from './dto/response-metodos-pago.dto';

@ApiTags('Métodos de pago')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('metodos-pago')
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 404, description: 'Método de pago no encontrado.' })
export class MetodosPagoController {
  constructor(private readonly metodosPagoService: MetodosPagoService) {}

  @ApiOperation({
    summary: 'Obtener todos los métodos de pago',
  })
  @ApiOkResponse({
    type: [MetodoPagoResponseDto],
    description: 'Mis métodos de pago',
  })
  @Get()
  findAll(@ActorActual() actor: Actor) {
    return this.metodosPagoService.findAll(actor.id);
  }

  @ApiOperation({
    summary: 'Obtener un método de pago predeterminado',
  })
  @ApiOkResponse({
    type: MetodoPagoResponseDto,
    description: 'Método de pago predeterminado',
  })
  @Get('predeterminado')
  findPredeterminado(@ActorActual() actor: Actor) {
    return this.metodosPagoService.findPredeterminado(actor.id);
  }

  @ApiOperation({
    summary: 'Obtener un método de pago por su ID',
  })
  @ApiOkResponse({
    type: MetodoPagoResponseDto,
    description: 'Método de pago encontrado',
  })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @ActorActual() actor: Actor) {
    return this.metodosPagoService.findOne(actor.id, id);
  }

  @ApiOperation({
    summary: 'Crear un nuevo método de pago',
  })
  @ApiCreatedResponse({
    type: MetodoPagoResponseDto,
    description: 'Método de pago creado',
  })
  @Post()
  @ApiResponse({
    status: 400,
    description: 'El token de la tarjeta no es válido o expiró.',
  })
  @ApiResponse({ status: 409, description: 'El token ya fue utilizado.' })
  create(
    @Body() createMetodosPagoDto: CreateMetodoPagoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.metodosPagoService.create(actor.id, createMetodosPagoDto);
  }

  // Ruta fija antes de PATCH(':id')
  @ApiOperation({
    summary: 'Actualizar un método de pago predeterminado',
  })
  @ApiOkResponse({
    type: MetodoPagoResponseDto,
    description: 'Método de pago predeterminado actualizado',
  })
  @Patch('predeterminado')
  updatePredeterminado(
    @Body() updateMetodosPagoDto: UpdateMetodoPagoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.metodosPagoService.updatePredeterminado(
      actor.id,
      updateMetodosPagoDto,
    );
  }

  @ApiOperation({
    summary: 'Actualizar un método de pago por su ID',
  })
  @ApiOkResponse({
    type: MetodoPagoResponseDto,
    description: 'Método de pago actualizado',
  })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateMetodosPagoDto: UpdateMetodoPagoDto,
    @ActorActual() actor: Actor,
  ) {
    return this.metodosPagoService.update(actor.id, id, updateMetodosPagoDto);
  }

  @ApiOperation({
    summary: 'Eliminar un método de pago por su ID',
  })
  @ApiResponse({ status: 204, description: 'Método de pago retirado.' })
  @ApiResponse({
    status: 409,
    description: 'Método asociado a una suscripción activa o pausada.',
  })
  @HttpCode(204)
  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<void> {
    return this.metodosPagoService.remove(actor.id, id);
  }
}
