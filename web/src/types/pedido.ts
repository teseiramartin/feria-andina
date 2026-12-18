import type { Producto } from './producto';

export const MAXIMO_PRODUCTOS_PEDIDO = 100;

export interface LineaPedido {
  producto: Producto;
  cantidad: number;
}

export interface NuevoPedido {
  cooperativa_id: number;
  items: { producto_id: number; cantidad: number }[];
}

export type EstadoPedido = 'pendiente' | 'recibido' | 'preparado' | 'entregado' | 'cancelado';
export type EstadoGestion = 'preparado' | 'entregado';

export interface ResumenPedido {
  id: number;
  consumidor_id: number;
  cooperativa_id: number;
  estado: EstadoPedido;
  total: number;
  fecha_creacion: string;
  fecha_actualizacion: string;
  fecha_entrega: string | null;
}

export interface Compra extends ResumenPedido {
  cooperativa_nombre: string;
}

export interface PaginaCompras {
  pedidos: Compra[];
  siguiente_cursor: number | null;
}

type DetallePedido = NuevoPedido['items'][number] & {
  id: number;
  pedido_id: number;
  precio_unitario: number;
};

export interface PedidoConsultado extends ResumenPedido {
  items: (DetallePedido & { producto_nombre: string })[];
}

export type PedidoCreado = Omit<ResumenPedido, 'estado' | 'fecha_entrega'> & {
  estado: 'pendiente';
  items: DetallePedido[];
};
