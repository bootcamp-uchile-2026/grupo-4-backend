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

import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';

// La lista pública no necesita token. Para incluir inactivos se valida
// el rol actual en la base, igual que en las operaciones administrativas.
@Injectable()
class ConsultaEntregaGuard implements CanActivate {
  constructor(
    private readonly auth: AuthGuard,
    private readonly roles: RolesGuard,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.query.incluirInactivos === 'true') {
      return (
        (await this.auth.canActivate(context)) &&
        this.roles.canActivate(context)
      );
    }
    return (
      req.headers.authorization === undefined || this.auth.canActivate(context)
    );
  }
}

@ApiTags('Métodos de entrega')
@Controller('metodos-entrega')
export class ConsultaEntregaController {
  constructor(private readonly metodosEntregaService: MetodosEntregaService) {}
  @ApiOperation({
    summary:
      'Consultar métodos activos sin sesión o incluir inactivos como ADMIN',
  })
  @ApiOkResponse({
    type: [MetodoEntregaResponseDto],
    description: 'Lista de métodos de entrega obtenida correctamente',
  })
  @ApiResponse({
    status: 403,
    description: 'Solo un ADMIN puede usar incluirInactivos.',
  })
  @ApiResponse({
    status: 401,
    description:
      'Token inválido o falta autenticación para consultar inactivos.',
  })
  @UseGuards(ConsultaEntregaGuard)
  @Roles(RolUsuario.ADMIN)
  @Get()
  findAll(@Query() query: MetodosEntregaQueryDto) {
    return this.metodosEntregaService.findAll(query);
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
  @ApiResponse({ status: 400, description: 'Datos de cotización inválidos.' })
  @Post('cotizar')
  @HttpCode(200)
  cotizar(@Body() cotizarEntregaDto: CotizarEntregaDto) {
    return this.metodosEntregaService.cotizar(cotizarEntregaDto);
  }
}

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
  @ApiResponse({ status: 204, description: 'Método de entrega eliminado.' })
  @ApiResponse({
    status: 409,
    description: 'El método está asociado a pedidos.',
  })
  @HttpCode(204)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.metodosEntregaService.remove(id);
  }
}
