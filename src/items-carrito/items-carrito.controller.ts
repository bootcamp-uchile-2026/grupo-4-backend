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
import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { ActorActual } from '../common/decorators/actor.decorator';
import type { Actor } from '../common/decorators/actor.decorator';
import { CreateItemsCarritoDto } from './dto/create-items-carrito.dto';
import { ItemsCarritoQueryDto } from './dto/query-items-carrito.dto';
import { ItemsCarritoResponseDto } from './dto/response-items-carrito.dto';
import { UpdateItemsCarritoDto } from './dto/update-items-carrito.dto';
import { ItemsCarritoService } from './items-carrito.service';

const PARAM_ITEM = {
  name: 'itemId',
  type: Number,
  example: 2,
  description: 'Identificador del producto dentro del carrito',
};

@ApiTags('Ítems del carrito')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('carrito/items')
@ApiResponse({ status: 401, description: 'No autenticado.' })
export class ItemsCarritoController {
  constructor(private readonly itemsCarritoService: ItemsCarritoService) {}

  @ApiOperation({
    summary: 'Obtener ítems del carrito',
    description:
      'Lista los ítems del carrito del usuario con búsqueda, filtro por conservación, orden y paginación.',
  })
  @ApiResponse({
    status: 200,
    description: 'Ítems obtenidos correctamente.',
    type: ItemsCarritoResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 400,
    description: 'Los parámetros de búsqueda no son válidos.',
  })
  @Get()
  findAll(
    @Query() query: ItemsCarritoQueryDto,
    @ActorActual() actor: Actor,
  ): Promise<ItemsCarritoResponseDto[]> {
    return this.itemsCarritoService.findAll(actor.id, query);
  }

  @ApiOperation({
    summary: 'Obtener ítem del carrito por producto',
    description: 'Obtiene un ítem del carrito mediante el id del producto.',
  })
  @ApiParam(PARAM_ITEM)
  @ApiResponse({
    status: 200,
    description: 'Ítem obtenido correctamente.',
    type: ItemsCarritoResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'El producto no está en tu carrito.',
  })
  @Get(':itemId')
  findOne(
    @Param('itemId', ParseIntPipe) itemId: number,
    @ActorActual() actor: Actor,
  ): Promise<ItemsCarritoResponseDto> {
    return this.itemsCarritoService.findOne(actor.id, itemId);
  }

  @ApiOperation({
    summary: 'Agregar producto al carrito',
    description:
      'Agrega un producto al carrito. Si ya estaba, suma las unidades. Valida que el producto esté activo, vigente y con stock.',
  })
  @ApiResponse({
    status: 201,
    description: 'Producto agregado correctamente.',
    type: ItemsCarritoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o se supera el máximo de 99 unidades.',
  })
  @ApiResponse({ status: 404, description: 'Producto no encontrado.' })
  @ApiResponse({
    status: 409,
    description: 'El producto no está disponible o no hay stock suficiente.',
  })
  @Post()
  create(
    @Body() dto: CreateItemsCarritoDto,
    @ActorActual() actor: Actor,
  ): Promise<ItemsCarritoResponseDto> {
    return this.itemsCarritoService.create(actor.id, dto);
  }

  @ApiOperation({
    summary: 'Actualizar cantidad de un producto del carrito',
    description: 'Fija la cantidad de unidades del producto en el carrito.',
  })
  @ApiParam(PARAM_ITEM)
  @ApiResponse({
    status: 200,
    description: 'Cantidad actualizada correctamente.',
    type: ItemsCarritoResponseDto,
  })
  @ApiResponse({ status: 400, description: 'La cantidad no es válida.' })
  @ApiResponse({
    status: 404,
    description: 'El producto no está en tu carrito.',
  })
  @ApiResponse({
    status: 409,
    description: 'El producto no está disponible o no hay stock suficiente.',
  })
  @Patch(':itemId')
  update(
    @Param('itemId', ParseIntPipe) itemId: number,
    @Body() dto: UpdateItemsCarritoDto,
    @ActorActual() actor: Actor,
  ): Promise<ItemsCarritoResponseDto> {
    return this.itemsCarritoService.update(actor.id, itemId, dto);
  }

  @ApiOperation({
    summary: 'Quitar producto del carrito',
    description:
      'Elimina un producto del carrito. Para vaciarlo, usa DELETE /carrito.',
  })
  @ApiParam(PARAM_ITEM)
  @ApiResponse({ status: 204, description: 'Producto quitado correctamente.' })
  @ApiResponse({
    status: 404,
    description: 'El producto no está en tu carrito.',
  })
  @Delete(':itemId')
  @HttpCode(204)
  remove(
    @Param('itemId', ParseIntPipe) itemId: number,
    @ActorActual() actor: Actor,
  ): Promise<void> {
    return this.itemsCarritoService.remove(actor.id, itemId);
  }
}
