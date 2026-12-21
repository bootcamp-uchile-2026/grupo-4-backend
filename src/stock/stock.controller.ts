import {
  BadRequestException,
  Controller,
  Req,
  UseGuards,
  Get,
  Body,
  Patch,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { StockService } from './stock.service';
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
  ApiResponse,
  OmitType,
  ApiTags,
} from '@nestjs/swagger';
import { StockResponseDto } from './dto/producto-response.dto';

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
