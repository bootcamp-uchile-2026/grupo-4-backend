import { formatearRut, normalizarRut, rutValido } from './rut.util';

describe('rut.util', () => {
  it('valida el dígito verificador (módulo 11)', () => {
    expect(rutValido('12.345.678-5')).toBe(true);
    expect(rutValido('12.345.678-9')).toBe(false);
    expect(rutValido('11.111.111-1')).toBe(true);
    expect(rutValido('7.775.777-K')).toBe(false);
  });

  it('soporta dígito verificador K y 0', () => {
    expect(rutValido('10.000.013-K')).toBe(true);
    expect(rutValido('10.000.013-k')).toBe(true);
    expect(rutValido('14.000.000-0')).toBe(true);
    expect(rutValido('14.000.000-K')).toBe(false);
  });

  it('rechaza formatos que no son RUT', () => {
    for (const malo of ['', 'abc', '1234', '123456789012', '12.345.67-5'])
      expect(rutValido(malo)).toBe(false);
  });

  it('normaliza para guardar y formatea para mostrar', () => {
    expect(normalizarRut('12.345.678-5')).toBe('12345678-5');
    expect(normalizarRut('10.000.013-k')).toBe('10000013-K');
    expect(formatearRut('12345678-5')).toBe('12.345.678-5');
  });
});
