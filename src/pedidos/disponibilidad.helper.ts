import { hoyISO } from 'src/common/utils/fecha.util';
import type { Producto } from '../productos/entities/producto.entity';

/** Normaliza el DATE de MySQL (string o Date) a YYYY-MM-DD. */
export const fechaISO = (valor: unknown): string | null => {
  if (!valor) return null;
  if (valor instanceof Date) {
    const mm = String(valor.getMonth() + 1).padStart(2, '0');
    const dd = String(valor.getDate()).padStart(2, '0');
    return `${valor.getFullYear()}-${mm}-${dd}`;
  }
  return typeof valor === 'string' ? valor.slice(0, 10) : null;
};

/**
 * Regla única de disponibilidad de un producto para vender `cantidad`
 * unidades: debe estar activo, no vencido y con stock suficiente.
 * Devuelve el motivo del problema, o null si está disponible.
 */
export const problemaDisponibilidad = (
  producto: Pick<
    Producto,
    'nombre' | 'activo' | 'fecha_vencimiento' | 'stock_cantidad'
  >,
  cantidad: number,
  hoy: string = hoyISO(),
): string | null => {
  const vence = fechaISO(producto.fecha_vencimiento);
  if (!producto.activo) return `"${producto.nombre}" ya no está disponible.`;
  if (vence && vence < hoy) return `"${producto.nombre}" está vencido.`;
  if (producto.stock_cantidad < cantidad)
    return `"${producto.nombre}": stock insuficiente (disponible ${producto.stock_cantidad}, solicitado ${cantidad}).`;
  return null;
};
