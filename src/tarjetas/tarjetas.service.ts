import { BadRequestException, Injectable } from '@nestjs/common';
import { hoyISO } from 'src/common/utils/fecha.util';
import { CreateTarjetaDto } from './dto/create-tarjeta.dto';
import { TarjetaResponseDto } from './dto/tarjeta-response.dto';
import {
  cumpleLuhn,
  detectarMarca,
  PasarelaSimuladaService,
  tarjetaVencida,
} from './pasarela-simulada.service';

@Injectable()
export class TarjetasService {
  constructor(private readonly pasarela: PasarelaSimuladaService) {}

  create(usuarioId: number, dto: CreateTarjetaDto): TarjetaResponseDto {
    if (!cumpleLuhn(dto.numero))
      throw new BadRequestException('El número de tarjeta no es válido.');

    const [mesTexto, anioTexto] = dto.vencimiento.split('/');
    const mes = Number(mesTexto);
    const anio = 2000 + Number(anioTexto);
    if (tarjetaVencida(mes, anio, hoyISO()))
      throw new BadRequestException('La tarjeta está vencida.');

    const marca = detectarMarca(dto.numero);
    const esAmex = /^3[47]/.test(dto.numero);
    if (dto.cvv.length !== (esAmex ? 4 : 3))
      throw new BadRequestException(
        `El CVV debe tener ${esAmex ? 4 : 3} dígitos para esta tarjeta.`,
      );

    const titular = dto.nombre.toUpperCase();
    const ultimosCuatro = dto.numero.slice(-4);
    // El número completo y el CVV no salen de este método.
    const { token, expiraEn } = this.pasarela.tokenizar(usuarioId, {
      marca,
      ultimosCuatro,
      mes,
      anio,
      titular,
    });

    return {
      nombre: titular,
      ultimosDigitos: ultimosCuatro,
      marca,
      mesExpiracion: mes,
      anioExpiracion: anio,
      tokenPasarela: token,
      tokenExpiraEn: expiraEn,
      mensaje: 'Tarjeta procesada correctamente (simulación)',
    };
  }
}
