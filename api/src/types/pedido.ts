import type { RequestHandler } from 'express';
import type { UsuarioAutenticado } from './autenticacion.js';

export const MAXIMO_ENTERO = 2147483647;
export const MAXIMO_ITEMS = 100;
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

export type ManejadorPedido = RequestHandler<
  Record<string, string>, Pedido | RespuestaErrorPedido, unknown,
  Record<string, unknown>,
  { esPedido: boolean; usuario: UsuarioAutenticado; entrada: NuevoPedido }
>;
