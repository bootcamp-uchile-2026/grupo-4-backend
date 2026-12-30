import { CategoriaQueryDto } from './dto/categoria-query.dto';
import {
  Controller,
  UploadedFile,
  UseInterceptors,
  HttpCode,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { CategoriasService } from './categorias.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';
import { CategoriaResponseDto } from './dto/categoria-response.dto';

import { AuthGuard } from '../autenticacion/guards/auth.guard';
import { RolesGuard } from '../autenticacion/guards/roles.guard';
import { Roles } from '../autenticacion/decorators/roles.decorator';
import { RolUsuario } from '../usuarios/enums/rol-usuario.enum';

import { FileInterceptor } from '@nestjs/platform-express';

const archivoCategoria = FileInterceptor('imagen', {
  limits: { fileSize: 1024 * 1024 },
});
const campos = {
  descripcion: {
    type: 'string',
    maxLength: 500,
    nullable: true,
    description:
      'Descripción opcional. Para quitarla envía null o un texto vacío.',
  },
  nombre: { type: 'string', maxLength: 100, example: 'Mermeladas' },
  imagen: {
    type: 'string',
    format: 'binary',
    description: 'JPG, PNG o WEBP de hasta 1 MB. Solo en multipart/form-data.',
  },
};

@ApiTags('Categorias')
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categoriasService: CategoriasService) {}

  @ApiOperation({
    summary: 'Obtener categorías',
    description:
      'Obtiene una lista de categorías, opcionalmente filtradas por nombre.',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de categorías obtenida correctamente.',
    type: CategoriaResponseDto,
    isArray: true,
  })
  @Get()
  findAll(@Query() query: CategoriaQueryDto): Promise<CategoriaResponseDto[]> {
    return this.categoriasService.findAll(
      query.nombre,
      query.orden,
      query.limite,
    );
  }

  @ApiOperation({
    summary: 'Obtener categoría por ID',
    description: 'Obtiene una categoría específica mediante su identificador.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la categoría',
  })
  @ApiResponse({
    status: 200,
    description: 'Categoría obtenida correctamente.',
    type: CategoriaResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID de la categoría no es válido.',
  })
  @ApiResponse({
    status: 404,
    description: 'Categoría no encontrada.',
  })
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<CategoriaResponseDto> {
    return this.categoriasService.findOne(id);
  }

  @ApiOperation({
    summary: 'Crear categoría',
    description: 'Solo los administradores pueden crear categorías.',
  })
  @ApiResponse({
    status: 201,
    description: 'Categoría creada correctamente.',
    type: CategoriaResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Los datos de la categoría no son válidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para crear categorías.',
  })
  @ApiResponse({
    status: 409,
    description: 'Ya existe una categoría con el nombre indicado.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiBody({
    schema: { type: 'object', properties: campos, required: ['nombre'] },
  })
  @ApiResponse({ status: 413, description: 'La imagen supera 1 MB.' })
  @UseInterceptors(archivoCategoria)
  @Post()
  create(
    @Body() createCategoriaDto: CreateCategoriaDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<CategoriaResponseDto> {
    return this.categoriasService.create(createCategoriaDto, imagen);
  }

  @ApiOperation({
    summary: 'Actualizar categoría',
    description:
      'Solo los administradores pueden actualizar categorías existentes.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la categoría',
  })
  @ApiResponse({
    status: 200,
    description: 'Categoría actualizada correctamente.',
    type: CategoriaResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'El ID o los datos de la categoría no son válidos.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para actualizar categorías.',
  })
  @ApiResponse({
    status: 404,
    description: 'Categoría no encontrada.',
  })
  @ApiResponse({
    status: 409,
    description: 'Ya existe una categoría con el nombre indicado.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiBody({ schema: { type: 'object', properties: campos } })
  @ApiResponse({ status: 413, description: 'La imagen supera 1 MB.' })
  @UseInterceptors(archivoCategoria)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCategoriaDto: UpdateCategoriaDto,
    @UploadedFile() imagen?: Express.Multer.File,
  ): Promise<CategoriaResponseDto> {
    return this.categoriasService.update(id, updateCategoriaDto, imagen);
  }

  @ApiOperation({ summary: 'Retirar la imagen sin eliminar la categoría' })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @Delete(':id/imagen')
  @HttpCode(204)
  @ApiResponse({ status: 204, description: 'Categoría sin imagen.' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada.' })
  async retirarImagen(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.categoriasService.update(id, {}, null);
  }

  @ApiOperation({
    summary: 'Eliminar categoría',
    description:
      'Solo los administradores pueden eliminar categorías. No se pueden eliminar categorías asociadas a productos.',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Identificador único de la categoría',
  })
  @ApiResponse({
    status: 204,
    description: 'Categoría eliminada correctamente.',
  })
  @ApiResponse({
    status: 400,
    description: 'El ID de la categoría no es válido.',
  })
  @ApiResponse({
    status: 401,
    description: 'Token no proporcionado o inválido.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes permisos para eliminar categorías.',
  })
  @ApiResponse({
    status: 404,
    description: 'Categoría no encontrada.',
  })
  @ApiResponse({
    status: 409,
    description: 'No se puede eliminar una categoría asociada a productos.',
  })
  @ApiBearerAuth()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RolUsuario.ADMIN)
  @HttpCode(204)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.categoriasService.remove(id);
  }
}
