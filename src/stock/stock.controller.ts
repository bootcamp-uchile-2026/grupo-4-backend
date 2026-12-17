import {
  BadRequestException,
  Controller,
  Req,
  UseGuards,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  HttpCode,
} from '@nestjs/common';
import { StockService } from './stock.service';
import { CreateStockDto } from './dto/create-stock.dto';
import { UpdateStockDto } from './dto/update-stock.dto';
import {
  AuthGuard,
  type AuthenticatedRequest,
} from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  OmitType,
  ApiTags,
} from '@nestjs/swagger';
import { StockResponseDto } from './dto/producto-response.dto';

@ApiTags('Stock')
@Controller('stock')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @ApiOperation({
    deprecated: true,
    summary: 'Obtener stock de un producto',
    description: 'Obtiene la información de stock asociada a un producto.',
  })
  @ApiParam({
    name: 'productoId',
    type: Number,
    example: 1,
    description: 'Identificador único del producto',
  })
  @ApiResponse({
    status: 200,
    description: 'Stock obtenido correctamente.',
    type: StockResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del producto no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe stock asociado al producto.',
  })
  @Get(':productoId')
  findOne(
    @Param('productoId', ParseIntPipe) productoId: number,
  ): Promise<StockResponseDto> {
    return this.stockService.findOne(productoId);
  }

  @ApiOperation({
    deprecated: true,
    summary: 'Crear stock',
    description: 'Establece la cantidad y el mínimo del producto.',
  })
  @ApiResponse({
    status: 201,
    description: 'Stock creado correctamente.',
    type: StockResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos del stock no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'El producto no existe.',
  })
  @ApiBearerAuth()
  @ApiResponse({ status: 401, description: 'Se requiere autenticación.' })
  @ApiResponse({
    status: 403,
    description: 'Solo ADMIN o el proveedor propietario.',
  })
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body() createStockDto: CreateStockDto,
  ): Promise<StockResponseDto> {
    return this.stockService.create(createStockDto, req.user!);
  }

  @ApiOperation({
    deprecated: true,
    summary: 'Actualizar stock',
    description: 'Actualiza la información de stock de un producto.',
  })
  @ApiParam({
    name: 'productoId',
    type: Number,
    example: 1,
    description: 'Identificador único del producto',
  })
  @ApiResponse({
    status: 200,
    description: 'Stock actualizado correctamente.',
    type: StockResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID o los datos del stock no son válidos.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe stock asociado al producto.',
  })
  @ApiBearerAuth()
  @ApiResponse({ status: 401, description: 'Se requiere autenticación.' })
  @ApiResponse({
    status: 403,
    description: 'Solo ADMIN o el proveedor propietario.',
  })
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @Patch(':productoId')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('productoId', ParseIntPipe) productoId: number,
    @Body() updateStockDto: UpdateStockDto,
  ): Promise<StockResponseDto> {
    return this.stockService.update(productoId, updateStockDto, req.user!);
  }

  @ApiOperation({
    deprecated: true,
    summary: 'Eliminar stock',
    description: 'Establece cantidad y mínimo en cero.',
  })
  @ApiParam({
    name: 'productoId',
    type: Number,
    example: 1,
    description: 'Identificador único del producto',
  })
  @ApiResponse({
    status: 204,
    description: 'Stock eliminado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del producto no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'No existe stock asociado al producto.',
  })
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiResponse({ status: 401, description: 'Se requiere autenticación.' })
  @ApiResponse({
    status: 403,
    description: 'Solo ADMIN o el proveedor propietario.',
  })
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @Delete(':productoId')
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('productoId', ParseIntPipe) productoId: number,
  ): Promise<void> {
    return this.stockService.remove(productoId, req.user!);
  }
}

class StockProductoDto extends OmitType(UpdateStockDto, [
  'productoId',
] as const) {}
@ApiTags('Stock')
@Controller('productos/:productoId/stock')
export class StockProductoController {
  constructor(private readonly stockService: StockService) {}

  @Get()
  @ApiOperation({ summary: 'Consultar el stock de un producto activo' })
  @ApiResponse({ status: 200, type: StockResponseDto })
  @ApiResponse({ status: 404, description: 'Producto no encontrado.' })
  findOne(@Param('productoId', ParseIntPipe) productoId: number) {
    return this.stockService.findOne(productoId);
  }

  @Patch()
  @ApiOperation({
    summary: 'Modificar el stock como ADMIN o proveedor propietario',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @ApiResponse({ status: 200, type: StockResponseDto })
  @ApiResponse({ status: 400, description: 'Cantidad o mínimo no válido.' })
  @ApiResponse({ status: 401, description: 'Se requiere autenticación.' })
  @ApiResponse({ status: 403, description: 'Sin permiso sobre el producto.' })
  @ApiResponse({ status: 404, description: 'Producto no encontrado.' })
  update(
    @Param('productoId', ParseIntPipe) productoId: number,
    @Body() dto: StockProductoDto,
    @Req() req: AuthenticatedRequest,
  ) {
    if (dto.cantidad === undefined && dto.stockMinimo === undefined)
      throw new BadRequestException('Indica cantidad o stockMinimo.');
    return this.stockService.update(productoId, dto, req.user!);
  }
}
