import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
  HttpCode,
  UseGuards,
  Req,
  UploadedFile,
  UploadedFiles,
  UnsupportedMediaTypeException,
  UseInterceptors,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiExtraModels,
  getSchemaPath,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
  ApiBody,
  ApiConsumes,
} from '@nestjs/swagger';

import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';

import { ProductosService } from './productos.service';
import {
  CreateProductoDto,
  FormularioProductoDto,
} from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { ProductoResponseDto } from './dto/producto-response.dto';
import { ProductosPaginadosDto } from './dto/productos-paginados.dto';
import { ProductoQueryDto } from './dto/producto-query.dto';
import { ImagenResponseDto } from '../archivos/dto/imagen-response.dto';

import { AuthGuard } from '../autenticacion/guards/auth.guard';
import type { AuthenticatedRequest } from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';

const limiteImagen = 1024 * 1024;

@ApiExtraModels(ProductoResponseDto, ProductosPaginadosDto)
@ApiTags('Productos')
@Controller('productos')
export class ProductosController {
  constructor(private readonly productosService: ProductosService) {}

  @ApiOperation({
    summary: 'Obtener productos',
    description:
      'Devuelve una lista. Si envías pagina o limite, devuelve productos y totales. Puedes ordenar sin paginar.',
  })
  @ApiResponse({
    status: 200,
    description: 'Productos filtrados con paginación opcional.',
    schema: {
      oneOf: [
        { type: 'array', items: { $ref: getSchemaPath(ProductoResponseDto) } },
        { $ref: getSchemaPath(ProductosPaginadosDto) },
      ],
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Los parámetros de búsqueda no son válidos.',
  })
  @Get()
  findAll(
    @Query() query: ProductoQueryDto,
  ): Promise<ProductoResponseDto[] | ProductosPaginadosDto> {
    return this.productosService.findAll(query);
  }

  @ApiOperation({
    deprecated: true,
    summary: 'Obtener productos más vendidos',
    description:
      'Ordena los productos activos por unidades vendidas. Excluye pedidos pendientes y cancelados del cálculo.',
  })
  @ApiQuery({
    name: 'limite',
    required: false,
    type: Number,
    example: 10,
    description: 'Cantidad máxima de productos a retornar, debe ser mayor a 0',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de productos más vendidos obtenida correctamente.',
    type: ProductoResponseDto,
    isArray: true,
  })
  @ApiResponse({
    status: 400,
    description: 'El límite indicado no es válido.',
  })
  @Get('top-ventas')
  findTopVentas(
    @Query('limite', new DefaultValuePipe(5), ParseIntPipe)
    limite: number,
  ): Promise<ProductoResponseDto[]> {
    return this.productosService.findTopVentas(limite);
  }

  @ApiOperation({
    summary: 'Obtener producto por ID',
    description: 'Obtiene un producto específico mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'ID del producto',
  })
  @ApiResponse({
    status: 200,
    description: 'Producto obtenido correctamente.',
    type: ProductoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del producto no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto no encontrado.',
  })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<ProductoResponseDto> {
    return this.productosService.findOne(id);
  }

  @ApiOperation({
    summary: 'Crear producto',
    description:
      'ADMIN puede crear cualquier producto. PROVEEDOR crea productos asociados a su cuenta.',
  })
  @ApiResponse({
    status: 201,
    description: 'Producto creado correctamente.',
    type: ProductoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos del producto no son válidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para crear productos.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: FormularioProductoDto })
  @ApiResponse({
    status: 404,
    description: 'Categoría o proveedor inexistente.',
  })
  @ApiResponse({ status: 413, description: 'Cada imagen admite hasta 1 MB.' })
  @ApiResponse({ status: 415, description: 'Se requiere multipart/form-data.' })
  @UseInterceptors(
    FilesInterceptor('imagenes', 5, { limits: { fileSize: limiteImagen } }),
  )
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @Post()
  create(
    @Body() createProductoDto: CreateProductoDto,
    @UploadedFiles() imagenes: Express.Multer.File[],
    @Req() request: AuthenticatedRequest,
  ): Promise<ProductoResponseDto> {
    if (!request.is('multipart/form-data')) {
      throw new UnsupportedMediaTypeException(
        'Envía los datos mediante multipart/form-data.',
      );
    }
    return this.productosService.create(
      createProductoDto,
      request.user!,
      imagenes,
    );
  }

  @ApiOperation({
    summary: 'Subir imagen de producto',
    description:
      'ADMIN puede subir imágenes a cualquier producto. PROVEEDOR solo puede subir imágenes a sus propios productos.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID del producto',
    example: 1,
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['archivo'],
      properties: {
        archivo: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Imagen subida correctamente.',
    type: ImagenResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Archivo inválido o demasiado grande.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para modificar este producto.',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto no encontrado.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @UseInterceptors(
    FileInterceptor('archivo', {
      limits: {
        fileSize: limiteImagen,
      },
    }),
  )
  @ApiResponse({ status: 413, description: 'Cada imagen admite hasta 1 MB.' })
  @Post(':id/imagenes')
  subirImagen(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: limiteImagen + 1,
          }),
          new FileTypeValidator({
            fileType: /^image\/(jpeg|png|webp)$/,
          }),
        ],
      }),
    )
    archivo: Express.Multer.File,
    @Req() request: AuthenticatedRequest,
  ): Promise<ImagenResponseDto> {
    return this.productosService.subirImagen(id, archivo, request.user!);
  }

  @ApiOperation({
    summary: 'Establecer imagen principal de un producto',
    description:
      'ADMIN puede modificar cualquier producto. PROVEEDOR solo puede modificar sus propios productos.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID del producto',
    example: 1,
  })
  @ApiParam({
    name: 'imagenId',
    type: Number,
    description: 'ID de la imagen asociada al producto',
    example: 5,
  })
  @ApiResponse({
    status: 200,
    description: 'Imagen principal actualizada correctamente.',
    type: ImagenResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Identificador no válido.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para modificar este producto.',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto o imagen no encontrado.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @Patch(':id/imagenes/:imagenId/principal')
  establecerImagenPrincipal(
    @Param('id', ParseIntPipe) id: number,
    @Param('imagenId', ParseIntPipe) imagenId: number,
    @Req() request: AuthenticatedRequest,
  ): Promise<ImagenResponseDto> {
    return this.productosService.establecerImagenPrincipal(
      id,
      imagenId,
      request.user!,
    );
  }

  @ApiOperation({
    summary: 'Eliminar imagen de producto',
    description:
      'ADMIN puede eliminar imágenes de cualquier producto. PROVEEDOR solo puede eliminar imágenes de sus propios productos.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    description: 'ID del producto',
    example: 1,
  })
  @ApiParam({
    name: 'imagenId',
    type: Number,
    description: 'ID de la imagen asociada al producto',
    example: 5,
  })
  @ApiResponse({
    status: 204,
    description: 'Imagen eliminada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'Identificador no válido.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para modificar este producto.',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto o imagen no encontrada.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @Delete(':id/imagenes/:imagenId')
  @HttpCode(204)
  eliminarImagen(
    @Param('id', ParseIntPipe) id: number,
    @Param('imagenId', ParseIntPipe) imagenId: number,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    return this.productosService.eliminarImagen(id, imagenId, request.user!);
  }

  @ApiOperation({
    summary: 'Actualizar producto',
    description:
      'ADMIN puede actualizar cualquier producto. PROVEEDOR solo puede actualizar sus propios productos.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'ID del producto',
  })
  @ApiResponse({
    status: 200,
    description: 'Producto actualizado correctamente.',
    type: ProductoResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID o los datos del producto no son válidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para actualizar este producto.',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto, categoría o proveedor no encontrado.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateProductoDto: UpdateProductoDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<ProductoResponseDto> {
    return this.productosService.update(id, updateProductoDto, request.user!);
  }

  @ApiOperation({
    summary: 'Eliminar producto',
    description:
      'ADMIN puede desactivar cualquier producto. PROVEEDOR solo puede desactivar sus propios productos.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'ID del producto',
  })
  @ApiResponse({
    status: 204,
    description: 'Producto eliminado correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID del producto no es válido.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para modificar este producto.',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto no encontrado.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN, RolUsuario.PROVEEDOR)
  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    return this.productosService.remove(id, request.user!);
  }
}
