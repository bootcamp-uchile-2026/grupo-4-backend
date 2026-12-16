import {
  aCentavos,
  centavosADecimal,
  centavosAPesos,
  precioUnitarioVigenteCentavos,
} from './dinero.util';

describe('dinero.util', () => {
  it('convierte entre pesos (string o number) y centavos sin errores de float', () => {
    expect(aCentavos('5990.00')).toBe(599000);
    expect(aCentavos(0.1 + 0.2)).toBe(30); // 0.30000000000000004
    expect(centavosAPesos(599000)).toBe(5990);
    expect(centavosADecimal(1999)).toBe('19.99');
  });

  it('aplica el descuento igual que el catálogo', () => {
    expect(precioUnitarioVigenteCentavos('5000.00', '10.00')).toBe(450000);
    expect(precioUnitarioVigenteCentavos('4990.00', '0.00')).toBe(499000);
    expect(precioUnitarioVigenteCentavos('9990', '15')).toBe(849150);
    expect(precioUnitarioVigenteCentavos('1000', '100')).toBe(0);
  });

  it('sumar centavos evita el error acumulado de sumar floats', () => {
    const lineas = Array.from({ length: 10 }, () =>
      precioUnitarioVigenteCentavos('0.10', '0'),
    );
    expect(centavosAPesos(lineas.reduce((a, b) => a + b, 0))).toBe(1);
  });
});
