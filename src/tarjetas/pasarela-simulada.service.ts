import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { hoyISO } from '../common/utils/fecha.util';
import { MarcaTarjeta } from '../metodos-pago/enum/metodos-pago.enum';
import type { MetodosPago } from '../metodos-pago/entities/metodos-pago.entity';

/** Metadatos no sensibles de una tarjeta (nunca incluye PAN ni CVV). */
export interface DatosTarjeta {
  marca: MarcaTarjeta;
  ultimosCuatro: string;
  mes: number;
  anio: number;
  titular: string;
}

export interface TokenTarjeta extends DatosTarjeta {
  jti: string;
}

export interface ResultadoAutorizacion {
  aprobado: boolean;
  referencia: string | null;
  motivo: string | null;
}

/** Contenido firmado del token (abreviado para mantenerlo corto). */
interface CargaToken {
  v: number;
  uid: number;
  m: MarcaTarjeta;
  l: string;
  mes: number;
  anio: number;
  t: string;
  exp: number;
  jti: string;
}

const VIGENCIA_TOKEN_MS = 15 * 60 * 1000;
const PREFIJO = 'tok_';

/** true si el vencimiento (mes/año) ya pasó. La tarjeta vale hasta fin de mes. */
export const tarjetaVencida = (
  mes: number | null | undefined,
  anio: number | null | undefined,
  hoy: string = hoyISO(),
): boolean => {
  if (!mes || !anio) return false;
  const [anioHoy, mesHoy] = hoy.split('-').map(Number);
  return anio < anioHoy || (anio === anioHoy && mes < mesHoy);
};

export const detectarMarca = (numero: string): MarcaTarjeta => {
  if (/^4/.test(numero)) return MarcaTarjeta.VISA;
  if (/^(5[1-5]|2(22[1-9]|2[3-9]\d|[3-6]\d{2}|7[01]\d|720))/.test(numero))
    return MarcaTarjeta.MASTERCARD;
  return MarcaTarjeta.OTRA;
};

export const cumpleLuhn = (numero: string): boolean => {
  let suma = 0;
  let doble = false;
  for (let i = numero.length - 1; i >= 0; i--) {
    let digito = Number(numero[i]);
    if (doble) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }
    suma += digito;
    doble = !doble;
  }
  return suma % 10 === 0;
};

/**
 * Pasarela de pago SIMULADA. Reemplaza a un proveedor real (Transbank,
 * Stripe, Mercado Pago...) durante el desarrollo:
 *
 * - Tokeniza: valida la tarjeta y emite un token firmado (HMAC) de corta
 *   vida con solo metadatos no sensibles. El PAN y el CVV se descartan.
 * - Autoriza: aprueba salvo tarjetas vencidas o terminadas en 0002.
 *
 * Al integrar un proveedor real, solo debe reemplazarse esta clase.
 */
@Injectable()
export class PasarelaSimuladaService {
  private readonly clave: Buffer;

  constructor(config: ConfigService) {
    // Clave derivada: un token de tarjeta jamás es válido como token de acceso.
    this.clave = createHmac('sha256', config.getOrThrow<string>('JWT_SECRET'))
      .update('pasarela-simulada.v1')
      .digest();
  }

  private firmar(carga: string): string {
    return createHmac('sha256', this.clave).update(carga).digest('base64url');
  }

  tokenizar(
    usuarioId: number,
    datos: DatosTarjeta,
  ): { token: string; jti: string; expiraEn: Date } {
    const jti = randomBytes(12).toString('hex');
    const expiraEn = new Date(Date.now() + VIGENCIA_TOKEN_MS);
    const carga = Buffer.from(
      JSON.stringify({
        v: 1,
        uid: usuarioId,
        m: datos.marca,
        l: datos.ultimosCuatro,
        mes: datos.mes,
        anio: datos.anio,
        t: datos.titular,
        exp: expiraEn.getTime(),
        jti,
      }),
    ).toString('base64url');
    return { token: `${PREFIJO}${carga}.${this.firmar(carga)}`, jti, expiraEn };
  }

  /** Verifica firma, vigencia y propietario del token. Lanza 400 si falla. */
  leerToken(token: string, usuarioId: number): TokenTarjeta {
    const invalido = () =>
      new BadRequestException('El token de la tarjeta no es válido o expiró.');

    if (!token.startsWith(PREFIJO)) throw invalido();
    const [carga, firma] = token.slice(PREFIJO.length).split('.');
    if (!carga || !firma) throw invalido();

    const esperada = Buffer.from(this.firmar(carga));
    const recibida = Buffer.from(firma);
    if (
      esperada.length !== recibida.length ||
      !timingSafeEqual(esperada, recibida)
    )
      throw invalido();

    let datos: CargaToken;
    try {
      datos = JSON.parse(
        Buffer.from(carga, 'base64url').toString('utf8'),
      ) as CargaToken;
    } catch {
      throw invalido();
    }
    if (datos.v !== 1 || datos.uid !== usuarioId || Date.now() > datos.exp)
      throw invalido();

    return {
      marca: datos.m,
      ultimosCuatro: datos.l,
      mes: datos.mes,
      anio: datos.anio,
      titular: datos.t,
      jti: datos.jti,
    };
  }

  /** Simula la autorización de un cobro con un método de pago guardado. */
  autorizar(metodo: MetodosPago): ResultadoAutorizacion {
    if (tarjetaVencida(metodo.vencimiento_mes, metodo.vencimiento_anio))
      return {
        aprobado: false,
        referencia: null,
        motivo: 'La tarjeta está vencida.',
      };
    if (metodo.ultimos_cuatro === '0002')
      return {
        aprobado: false,
        referencia: null,
        motivo: 'El emisor rechazó el pago (simulación).',
      };
    return {
      aprobado: true,
      referencia: `SIM-${randomBytes(6).toString('hex').toUpperCase()}`,
      motivo: null,
    };
  }
}
