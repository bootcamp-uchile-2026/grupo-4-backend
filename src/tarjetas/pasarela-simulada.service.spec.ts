import type { ConfigService } from '@nestjs/config';
import type { MetodosPago } from '../metodos-pago/entities/metodos-pago.entity';
import { MarcaTarjeta } from '../metodos-pago/enum/metodos-pago.enum';
import {
  cumpleLuhn,
  detectarMarca,
  PasarelaSimuladaService,
  tarjetaVencida,
} from './pasarela-simulada.service';

const configCon = (secreto: string) =>
  ({ getOrThrow: () => secreto }) as unknown as ConfigService;
const config = configCon('secreto-de-prueba-0123456789');
const datos = {
  marca: MarcaTarjeta.VISA,
  ultimosCuatro: '4242',
  mes: 12,
  anio: 2035,
  titular: 'JUAN PEREZ',
};

describe('tarjetas (validaciones)', () => {
  it('valida el número con Luhn', () => {
    expect(cumpleLuhn('4242424242424242')).toBe(true);
    expect(cumpleLuhn('4242424242424241')).toBe(false);
    expect(cumpleLuhn('5555555555554444')).toBe(true);
  });

  it('detecta la marca', () => {
    expect(detectarMarca('4242424242424242')).toBe(MarcaTarjeta.VISA);
    expect(detectarMarca('5555555555554444')).toBe(MarcaTarjeta.MASTERCARD);
    expect(detectarMarca('2223003122003222')).toBe(MarcaTarjeta.MASTERCARD);
    expect(detectarMarca('378282246310005')).toBe(MarcaTarjeta.OTRA);
  });

  it('la tarjeta vale hasta el último día de su mes de vencimiento', () => {
    expect(tarjetaVencida(12, 2026, '2026-12-31')).toBe(false);
    expect(tarjetaVencida(12, 2026, '2027-01-01')).toBe(true);
    expect(tarjetaVencida(1, 2020, '2026-12-14')).toBe(true);
    expect(tarjetaVencida(null, null)).toBe(false);
  });
});

describe('PasarelaSimuladaService', () => {
  const pasarela = new PasarelaSimuladaService(config);

  it('el token se puede leer solo por su dueño y no contiene el PAN', () => {
    const { token, jti } = pasarela.tokenizar(7, datos);
    expect(token).not.toContain('4242424242424242');
    expect(pasarela.leerToken(token, 7)).toEqual({ ...datos, jti });
    expect(() => pasarela.leerToken(token, 8)).toThrow();
  });

  it('rechaza tokens alterados, mal formados o firmados con otra clave', () => {
    const { token } = pasarela.tokenizar(7, datos);
    const [carga, firma] = token.slice(4).split('.');
    const otraCarga = Buffer.from(
      JSON.stringify({
        ...JSON.parse(Buffer.from(carga, 'base64url').toString()),
        uid: 8,
      }),
    ).toString('base64url');
    expect(() => pasarela.leerToken(`tok_${otraCarga}.${firma}`, 8)).toThrow();
    expect(() => pasarela.leerToken('basura', 7)).toThrow();
    expect(() => pasarela.leerToken(`tok_${carga}`, 7)).toThrow();

    const ajena = new PasarelaSimuladaService(configCon('otra-clave'));
    expect(() => ajena.leerToken(token, 7)).toThrow();
  });

  it('rechaza tokens vencidos', () => {
    const { token } = pasarela.tokenizar(7, datos);
    const ahora = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(ahora + 16 * 60 * 1000);
    expect(() => pasarela.leerToken(token, 7)).toThrow();
    jest.restoreAllMocks();
  });

  it('autoriza salvo tarjetas vencidas o terminadas en 0002', () => {
    const base = {
      ultimos_cuatro: '4242',
      vencimiento_mes: 12,
      vencimiento_anio: 2035,
    } as MetodosPago;
    expect(pasarela.autorizar(base)).toMatchObject({ aprobado: true });
    expect(pasarela.autorizar(base).referencia).toMatch(/^SIM-[0-9A-F]{12}$/);
    expect(
      pasarela.autorizar({ ...base, ultimos_cuatro: '0002' }),
    ).toMatchObject({
      aprobado: false,
    });
    expect(
      pasarela.autorizar({ ...base, vencimiento_anio: 2020 }),
    ).toMatchObject({
      aprobado: false,
      motivo: 'La tarjeta está vencida.',
    });
  });
});
