import type { ManejadorApi } from './autenticacion.js';
import type { EstadoPedido } from './pedido.js';

export interface CooperativaPanel {
  id: number;
  nombre: string;
  activa: boolean;
}

export interface ResumenPanel {
  cooperativas: CooperativaPanel[];
  disponibles: number;
  agotados: number;
  pedidos: Record<EstadoPedido, number>;
}

interface RegistroPanel {
  id: number;
  cooperativa_id: number;
  cooperativa_nombre: string;
}

export interface ProductoPanel extends RegistroPanel {
  nombre: string;
  stock: number;
}

export interface PedidoPanel extends RegistroPanel {
  fecha_creacion: string;
  estado: EstadoPedido;
  total: number;
}

export type ManejadorPanel<Respuesta = unknown> = ManejadorApi<Respuesta, { filtroCooperativa: number | null }>;
