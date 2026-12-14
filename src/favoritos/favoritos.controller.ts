import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  AuthGuard,
  type AuthenticatedRequest,
} from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';
import { CreateFavoritoDto } from './dto/create-favorito.dto';
import { FavoritoResponseDto } from './dto/favorito-response.dto';
import { FavoritosService } from './favoritos.service';

@ApiTags('Favoritos')
@ApiBearerAuth()
@ApiResponse({
  status: 401,
  description: 'Se requiere un usuario autenticado.',
})
@UseGuards(AuthGuard, RolesGuard)
@Roles(RolUsuario.CLIENTE, RolUsuario.PROVEEDOR, RolUsuario.ADMIN)
@Controller('usuarios/me/favoritos')
export class FavoritosController {
  constructor(private readonly favoritosService: FavoritosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar los ID de mis productos favoritos activos' })
  @ApiResponse({
    status: 200,
    schema: { type: 'array', items: { type: 'integer' }, example: [3, 8] },
  })
  findAll(@Req() req: AuthenticatedRequest): Promise<number[]> {
    return this.favoritosService.findAll(req.user!.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Agregar un producto a mis favoritos' })
  @ApiResponse({ status: 201, type: FavoritoResponseDto })
  @ApiResponse({
    status: 400,
    description: 'Identificador de producto inválido.',
  })
  @ApiResponse({ status: 404, description: 'Producto inexistente o inactivo.' })
  @ApiResponse({
    status: 409,
    description: 'El producto ya está en tus favoritos.',
  })
  add(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateFavoritoDto,
  ): Promise<FavoritoResponseDto> {
    return this.favoritosService.add(req.user!.sub, dto.productoId);
  }

  @Delete(':productoId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Quitar un producto de mis favoritos' })
  @ApiParam({ name: 'productoId', type: Number, example: 8 })
  @ApiResponse({ status: 204, description: 'Favorito eliminado.' })
  @ApiResponse({
    status: 400,
    description: 'Identificador de producto inválido.',
  })
  @ApiResponse({
    status: 404,
    description: 'El producto no está en tus favoritos.',
  })
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('productoId', ParseIntPipe) productoId: number,
  ): Promise<void> {
    return this.favoritosService.remove(req.user!.sub, productoId);
  }
}
