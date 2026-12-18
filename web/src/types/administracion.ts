import type { Cooperativa } from './cooperativa';
import type { Compra, EstadoPedido } from './pedido';

export interface ResumenAdministracion {
  cooperativas: (Cooperativa & { activa: boolean })[];
  disponibles: number;
  agotados: number;
  pedidos: Record<EstadoPedido, number>;
}

export interface ProductoAdministracion {
  id: number;
  nombre: string;
  cooperativa_id: number;
  cooperativa_nombre: string;
  stock: number;
}

export type PedidoAdministracion = Pick<Compra,
  'id' | 'cooperativa_id' | 'cooperativa_nombre' | 'fecha_creacion' | 'estado' | 'total'
>;
