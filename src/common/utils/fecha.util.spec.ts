import { formatearFechaLarga, hoyISO, sumarDiasHabiles } from './fecha.util';

describe('fecha.util', () => {
  it('suma días hábiles saltándose fines de semana', () => {
    // viernes 2026-12-18 (mediodía UTC) + 1 día hábil = lunes 21
    expect(sumarDiasHabiles(new Date('2026-12-18T15:00:00Z'), 1)).toBe(
      '2026-12-21',
    );
    // lunes + 5 días hábiles = lunes siguiente
    expect(sumarDiasHabiles(new Date('2026-12-14T15:00:00Z'), 5)).toBe(
      '2026-12-21',
    );
    expect(sumarDiasHabiles(new Date('2026-12-14T15:00:00Z'), 0)).toBe(
      '2026-12-14',
    );
  });

  it('usa la fecha de Chile, no la de UTC, cerca de medianoche', () => {
    // 02:00 UTC del 15 = 23:00 del 14 en Santiago (UTC-3 en verano)
    expect(hoyISO(new Date('2026-12-15T02:00:00Z'))).toBe('2026-12-14');
  });

  it('formatea la fecha en español con la primera letra en mayúscula', () => {
    expect(formatearFechaLarga('2026-12-22')).toBe('Martes 22 de diciembre');
  });
});
