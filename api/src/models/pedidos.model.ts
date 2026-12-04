import type { PoolClient } from 'pg';
import type { ItemNuevoPedido, NuevoPedido } from '../types/pedido.js';

interface CabeceraPedido {
  id: number;
  consumidor_id: number;
  cooperativa_id: number;
  estado: 'pendiente';
  total: string;
  fecha_creacion: Date;
  fecha_actualizacion: Date;
}

export interface DetallePersistido extends ItemNuevoPedido {
  id: number;
  pedido_id: number;
  precio_unitario: string;
}

export async function insertarPedido(cliente: PoolClient, entrada: NuevoPedido, consumidorId: number, total: string) {
  const resultado = await cliente.query<CabeceraPedido>(
    `INSERT INTO pedidos (consumidor_id, cooperativa_id, estado, total)
     VALUES ($1, $2, 'pendiente', $3)
     RETURNING id, consumidor_id, cooperativa_id, estado, total, fecha_creacion, fecha_actualizacion`,
    [consumidorId, entrada.cooperativa_id, total],
  );
  const pedido = resultado.rows[0];
  if (!pedido) throw new Error('No se pudo persistir el pedido');
  return pedido;
}

export async function insertarDetalle(cliente: PoolClient, pedidoId: number, item: ItemNuevoPedido, precio: string) {
  const resultado = await cliente.query<DetallePersistido>(
    `INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario)
     VALUES ($1, $2, $3, $4)
     RETURNING id, pedido_id, producto_id, cantidad, precio_unitario`,
    [pedidoId, item.producto_id, item.cantidad, precio],
  );
  const detalle = resultado.rows[0];
  if (!detalle) throw new Error('No se pudo persistir el detalle');
  return detalle;
}
