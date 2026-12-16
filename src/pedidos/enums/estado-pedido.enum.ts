/** Estados de un pedido tal como los expone la API. */
export enum EstadoPedido {
  PENDIENTE = 'Pendiente',
  CONFIRMADO = 'Confirmado',
  EN_PREPARACION = 'En preparación',
  EN_DESPACHO = 'En despacho',
  ENTREGADO = 'Entregado',
  CANCELADO = 'Cancelado',
}

/** Valores del ENUM de `pedidos.estado` en la base de datos. */
export type EstadoPedidoDb =
  'PENDING' | 'CONFIRMED' | 'PREPARING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export const ESTADOS_PEDIDO_DB: EstadoPedidoDb[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

export const ESTADO_PEDIDO_A_DB: Record<EstadoPedido, EstadoPedidoDb> = {
  [EstadoPedido.PENDIENTE]: 'PENDING',
  [EstadoPedido.CONFIRMADO]: 'CONFIRMED',
  [EstadoPedido.EN_PREPARACION]: 'PREPARING',
  [EstadoPedido.EN_DESPACHO]: 'SHIPPED',
  [EstadoPedido.ENTREGADO]: 'DELIVERED',
  [EstadoPedido.CANCELADO]: 'CANCELLED',
};

export const ESTADO_PEDIDO_DESDE_DB: Record<EstadoPedidoDb, EstadoPedido> = {
  PENDING: EstadoPedido.PENDIENTE,
  CONFIRMED: EstadoPedido.CONFIRMADO,
  PREPARING: EstadoPedido.EN_PREPARACION,
  SHIPPED: EstadoPedido.EN_DESPACHO,
  DELIVERED: EstadoPedido.ENTREGADO,
  CANCELLED: EstadoPedido.CANCELADO,
};

/** Transiciones válidas entre estados (flujo normal). */
export const TRANSICIONES_PEDIDO: Record<EstadoPedido, EstadoPedido[]> = {
  [EstadoPedido.PENDIENTE]: [EstadoPedido.CONFIRMADO, EstadoPedido.CANCELADO],
  [EstadoPedido.CONFIRMADO]: [
    EstadoPedido.EN_PREPARACION,
    EstadoPedido.CANCELADO,
  ],
  [EstadoPedido.EN_PREPARACION]: [
    EstadoPedido.EN_DESPACHO,
    EstadoPedido.CANCELADO,
  ],
  [EstadoPedido.EN_DESPACHO]: [EstadoPedido.ENTREGADO],
  [EstadoPedido.ENTREGADO]: [],
  [EstadoPedido.CANCELADO]: [],
};

/** Secuencia del flujo normal, usada para avanzar un pedido hasta un estado. */
export const SECUENCIA_PEDIDO: EstadoPedido[] = [
  EstadoPedido.PENDIENTE,
  EstadoPedido.CONFIRMADO,
  EstadoPedido.EN_PREPARACION,
  EstadoPedido.EN_DESPACHO,
  EstadoPedido.ENTREGADO,
];

/** Estados desde los cuales el propio cliente puede cancelar su pedido. */
export const ESTADOS_CANCELABLES_POR_CLIENTE: EstadoPedido[] = [
  EstadoPedido.PENDIENTE,
  EstadoPedido.CONFIRMADO,
];

export const estadoDesdeDb = (valor: string): EstadoPedido =>
  ESTADO_PEDIDO_DESDE_DB[valor as EstadoPedidoDb];
