import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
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
} from 'src/common/decorators/actor.decorator';
import type { Actor } from 'src/common/decorators/actor.decorator';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import { PedidosService } from './pedidos.service';
import { PedidoResponseDto } from './dto/pedido-response.dto';
import { CreatePedidoDto } from './dto/create-pedido.dto';
import { PedidosQueryDto } from './dto/query-pedidos.dto';

@ApiTags('Pedidos')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles(...TODOS_LOS_ROLES)
@Controller('pedidos')
@ApiResponse({ status: 401, description: 'No autenticado.' })
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @ApiOperation({
    summary: 'Obtener pedidos',
    description:
      'Un cliente obtiene sus propios pedidos; un ADMIN obtiene los de todos (opcionalmente filtrados por usuario o estado). Más recientes primero.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de pedidos obtenida correctamente.',
    type: PedidoResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 400,
    description: 'Los parámetros de búsqueda no son válidos.',
  })
  @Get()
  findAll(
    @Query() query: PedidosQueryDto,
    @ActorActual() actor: Actor,
  ): Promise<PedidoResponseDto[]> {
    return this.pedidosService.findAll(actor, query);
  }

  @ApiOperation({
    summary: 'Obtener pedido por ID',
    description:
      'Obtiene un pedido mediante su identificador. Solo el dueño o un ADMIN.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único del pedido',
  })
  @ApiResponse({
    status: 200,
    description: 'Pedido obtenido correctamente.',
    type: PedidoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del pedido no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Pedido no encontrado.',
  })
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @ActorActual() actor: Actor,
  ): Promise<PedidoResponseDto> {
    return this.pedidosService.findOne(id, actor);
  }

  @ApiOperation({
    summary: 'Crear pedido (manual)',
    description:
      'Solo ADMIN. Crea un pedido Pendiente para un usuario a partir de productos explícitos, sin carrito ni pago: valida disponibilidad y descuenta stock. Las compras de clientes se realizan con POST /checkout.',
  })
  @ApiResponse({
    status: 201,
    description: 'Pedido creado correctamente.',
    type: PedidoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos del pedido no son válidos.',
  })
  @ApiResponse({ status: 403, description: 'Solo un ADMIN puede hacerlo.' })
  @ApiResponse({
    status: 404,
    description:
      'El usuario, la dirección, el método de entrega o algún producto no existe.',
  })
  @ApiResponse({
    status: 409,
    description:
      'Algún producto no está disponible o no tiene stock suficiente.',
  })
  @ApiResponse({
    status: 422,
    description: 'El método de entrega no sirve para estos productos o comuna.',
  })
  @Roles(RolUsuario.ADMIN)
  @Post()
  create(
    @Body() createPedidoDto: CreatePedidoDto,
    @ActorActual() actor: Actor,
  ): Promise<PedidoResponseDto> {
    return this.pedidosService.create(createPedidoDto, actor);
  }
}
