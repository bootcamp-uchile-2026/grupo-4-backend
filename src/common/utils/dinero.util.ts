/**
 * Utilidades de dinero.
 *
 * MySQL devuelve los DECIMAL como string y operar con floats produce errores
 * de redondeo, por lo que todos los cálculos se hacen en centavos (enteros).
 */

/** Convierte un valor monetario (string o number) a centavos enteros. */
export const aCentavos = (valor: string | number): number =>
  Math.round(Number(valor) * 100);

/** Convierte centavos a pesos (number) para las respuestas de la API. */
export const centavosAPesos = (centavos: number): number => centavos / 100;

/** Convierte centavos a la representación DECIMAL(12,2) que espera MySQL. */
export const centavosADecimal = (centavos: number): string =>
  (centavos / 100).toFixed(2);

/**
 * Precio unitario vigente (con descuento) en centavos.
 *
 * Usa exactamente la misma fórmula que el catálogo de productos
 * (`precioDescuento`), de modo que el carrito cobre lo que el cliente vio.
 */
export const precioUnitarioVigenteCentavos = (
  precio: string | number,
  descuento: string | number,
): number => Math.round(Number(precio) * (1 - Number(descuento) / 100) * 100);
