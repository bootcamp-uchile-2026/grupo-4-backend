import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  HttpCode,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiCreatedResponse,
  ApiOperation,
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
import { MetodosEntregaQueryDto } from './dto/query-metodos-entrega.dto';
import { MetodoEntregaResponseDto } from './dto/response-metodos-entrega.dto';
import { MetodosEntregaService } from './metodos-entrega.service';
import { CreateMetodosEntregaDto } from './dto/create-metodos-entrega.dto';
import { CotizarEntregaDto } from './dto/cotizar-entrega.dto';
import { UpdateMetodosEntregaDto } from './dto/update-metodos-entrega.dto';
import { CotizacionEntregaResponseDto } from './dto/response-cotizar-entrega.dto';

@ApiTags('Métodos de entrega')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(RolUsuario.ADMIN)
@Controller('metodos-entrega')
@ApiResponse({ status: 401, description: 'No autenticado.' })
@ApiResponse({ status: 403, description: 'No tienes permisos.' })
export class MetodosEntregaController {
  constructor(private readonly metodosEntregaService: MetodosEntregaService) {}

  @ApiOperation({
    summary: 'Obtener todos los métodos de entrega',
  })
  @ApiOkResponse({
    type: [MetodoEntregaResponseDto],
    description: 'Lista de métodos de entrega obtenida correctamente',
  })
  @ApiResponse({
    status: 403,
    description: 'Solo un ADMIN puede usar incluirInactivos.',
  })
  @Roles(...TODOS_LOS_ROLES)
  @Get()
  findAll(@Query() query: MetodosEntregaQueryDto, @ActorActual() actor: Actor) {
    return this.metodosEntregaService.findAll(query, actor);
  }

  @ApiOperation({
    summary:
      'Cotizar métodos de entrega para los productos y la comuna indicados',
  })
  @ApiOkResponse({
    type: CotizacionEntregaResponseDto,
    description: 'Métodos evaluados para los productos y la comuna indicados',
  })
  @ApiResponse({ status: 404, description: 'Algún producto no existe.' })
  @Roles(...TODOS_LOS_ROLES)
  @Post('cotizar')
  @HttpCode(200)
  cotizar(@Body() cotizarEntregaDto: CotizarEntregaDto) {
    return this.metodosEntregaService.cotizar(cotizarEntregaDto);
  }

  @ApiOperation({
    summary: 'Obtener un método de entrega por su ID',
  })
  @ApiOkResponse({
    type: MetodoEntregaResponseDto,
    description: 'Método de entrega obtenido correctamente',
  })
  @ApiResponse({ status: 404, description: 'Método de entrega no encontrado.' })
  @Roles(...TODOS_LOS_ROLES)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @ActorActual() actor: Actor) {
    return this.metodosEntregaService.findOne(id, actor);
  }

  @ApiOperation({
    summary: 'Crear un nuevo método de entrega',
  })
  @ApiCreatedResponse({
    type: MetodoEntregaResponseDto,
    description: 'Método de entrega creado correctamente',
  })
  @ApiResponse({ status: 409, description: 'El nombre ya existe.' })
  @Post()
  create(@Body() createMetodosEntregaDto: CreateMetodosEntregaDto) {
    return this.metodosEntregaService.create(createMetodosEntregaDto);
  }

  @ApiOperation({
    summary: 'Actualizar un método de entrega por su ID',
  })
  @ApiOkResponse({
    type: MetodoEntregaResponseDto,
    description: 'Método de entrega actualizado correctamente',
  })
  @ApiResponse({ status: 404, description: 'Método de entrega no encontrado.' })
  @ApiResponse({ status: 409, description: 'El nombre ya existe.' })
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateMetodosEntregaDto: UpdateMetodosEntregaDto,
  ) {
    return this.metodosEntregaService.update(id, updateMetodosEntregaDto);
  }

  @ApiOperation({
    summary: 'Eliminar un método de entrega por su ID',
  })
  @ApiOkResponse({
    description: 'Método de entrega eliminado correctamente',
  })
  @ApiResponse({
    status: 409,
    description: 'El método está asociado a pedidos.',
  })
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.metodosEntregaService.remove(id);
  }
}
