import type { ManejadorApi } from './autenticacion.js';

export const MAXIMO_ENTERO = 2147483647;
export const MAXIMO_ITEMS = 100;
export const PEDIDOS_POR_PAGINA = 10;
export const MAXIMO_TOTAL_CENTAVOS = 99999999999999n;

export interface ItemNuevoPedido {
  producto_id: number;
  cantidad: number;
}

export interface NuevoPedido {
  cooperativa_id: number;
  items: ItemNuevoPedido[];
}

export interface DetallePedido extends ItemNuevoPedido {
  id: number;
  pedido_id: number;
  precio_unitario: number;
}

export interface Pedido {
  id: number;
  consumidor_id: number;
  cooperativa_id: number;
  estado: 'pendiente';
  total: number;
  fecha_creacion: string;
  fecha_actualizacion: string;
  items: DetallePedido[];
}

export interface RespuestaErrorPedido {
  error: { codigo: string; mensaje: string };
}

export type EstadoPedido = 'pendiente' | 'recibido' | 'preparado' | 'entregado' | 'cancelado';
export type EstadoGestion = 'preparado' | 'entregado';
export type AlcancePedido = { rol: 'consumidor' | 'cooperativa'; id: number };

export interface ResumenPedido extends Omit<Pedido, 'estado' | 'items'> {
  estado: EstadoPedido;
  fecha_entrega: string | null;
}

export interface PedidoConsultado extends ResumenPedido {
  items: (DetallePedido & { producto_nombre: string })[];
}

export interface PaginaPedidos {
  pedidos: (ResumenPedido & { cooperativa_nombre: string })[];
  siguiente_cursor: number | null;
}

export type ManejadorListadoPedidos<Respuesta = ResumenPedido[] | PaginaPedidos> = ManejadorApi<Respuesta, {
  paginacion: { cursor: number | null } | null;
}>;

export type ManejadorPedido = ManejadorApi<Pedido | RespuestaErrorPedido, { entrada: NuevoPedido }>;
