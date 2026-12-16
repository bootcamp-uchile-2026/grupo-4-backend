import { Injectable } from '@nestjs/common';
import { Direccion } from '../direcciones/entities/direccion.entity';
import { DireccionesService } from '../direcciones/direcciones.service';
import { CreateDatoDespachoDto } from './dto/create-datos-despacho.dto';
import { DatoDespachoResponseDto } from './dto/response-datos-despacho.dto';
import { UpdateDatosDespachoDto } from './dto/update-datos-despacho.dto';

/**
 * Datos de despacho = dirección + quién recibe + indicaciones. Usa la misma
 * tabla `direcciones` y las mismas reglas (predeterminada, archivado).
 */
@Injectable()
export class DatosDespachoService {
  constructor(private readonly direcciones: DireccionesService) {}

  private aResponse(d: Direccion): DatoDespachoResponseDto {
    return {
      ...this.direcciones.aResponse(d),
      alias: d.alias ?? null,
      nombreReceptor: d.nombre_receptor ?? null,
      telefono: d.telefono ?? null,
      instrucciones: d.instrucciones ?? null,
    };
  }

  private aDatos(dto: UpdateDatosDespachoDto) {
    return {
      alias: dto.alias,
      nombre_receptor: dto.nombreReceptor,
      telefono: dto.telefono,
      calle: dto.calle,
      numero: dto.numero,
      comuna: dto.comuna,
      ciudad: dto.ciudad,
      region: dto.region,
      instrucciones: dto.instrucciones,
    };
  }

  async create(
    usuarioId: number,
    dto: CreateDatoDespachoDto,
  ): Promise<DatoDespachoResponseDto> {
    return this.aResponse(
      await this.direcciones.crearEntidad(
        usuarioId,
        this.aDatos(dto),
        dto.esPredeterminado,
      ),
    );
  }

  async findAll(usuarioId: number): Promise<DatoDespachoResponseDto[]> {
    return (await this.direcciones.listarEntidades(usuarioId)).map((d) =>
      this.aResponse(d),
    );
  }

  async findPredeterminada(
    usuarioId: number,
  ): Promise<DatoDespachoResponseDto> {
    return this.aResponse(
      await this.direcciones.obtenerPredeterminadaEntidad(usuarioId),
    );
  }

  async findOne(
    usuarioId: number,
    id: number,
  ): Promise<DatoDespachoResponseDto> {
    return this.aResponse(await this.direcciones.obtenerEntidad(usuarioId, id));
  }

  async update(
    usuarioId: number,
    id: number,
    dto: UpdateDatosDespachoDto,
  ): Promise<DatoDespachoResponseDto> {
    return this.aResponse(
      await this.direcciones.actualizarEntidad(
        usuarioId,
        id,
        this.aDatos(dto),
        dto.esPredeterminado,
      ),
    );
  }

  async updatePredeterminada(
    usuarioId: number,
    dto: UpdateDatosDespachoDto,
  ): Promise<DatoDespachoResponseDto> {
    const actual =
      await this.direcciones.obtenerPredeterminadaEntidad(usuarioId);
    return this.update(usuarioId, actual.id, dto);
  }

  async remove(
    usuarioId: number,
    id: number,
  ): Promise<DatoDespachoResponseDto> {
    return this.aResponse(await this.direcciones.eliminar(usuarioId, id));
  }
}
