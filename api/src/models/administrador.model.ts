import type { PoolClient } from 'pg';
import type { CooperativaPanel, ProductoPanel } from '../types/administrador.js';
import type { CabeceraPersistida } from './pedidos.model.js';

type EstadoPersistido = CabeceraPersistida['estado'];

export async function listarOpcionesPanel(cliente: PoolClient) {
  const { rows } = await cliente.query<CooperativaPanel>(
    'SELECT id, nombre, activa FROM cooperativas ORDER BY nombre, id',
  );
  return rows;
}

// Los agregados son independientes para evitar multiplicar productos por pedidos.
export async function contarProductosPanel(cliente: PoolClient, filtro: number | null) {
  const { rows } = await cliente.query<{ disponibles: number; agotados: number }>(
    `SELECT count(*) FILTER (WHERE stock > 0)::integer AS disponibles,
            count(*) FILTER (WHERE stock = 0)::integer AS agotados
     FROM productos WHERE activo AND ($1::integer IS NULL OR cooperativa_id = $1)`, [filtro],
  );
  const conteo = rows[0];
  if (!conteo) throw new Error('Falta el conteo de productos');
  return conteo;
}

export async function contarPedidosPanel(cliente: PoolClient, filtro: number | null) {
  const { rows } = await cliente.query<{ estado: EstadoPersistido; cantidad: number }>(
    `SELECT estado, count(*)::integer AS cantidad FROM pedidos
     WHERE $1::integer IS NULL OR cooperativa_id = $1 GROUP BY estado`, [filtro],
  );
  return rows;
}

export async function listarProductosPanel(cliente: PoolClient, filtro: number | null) {
  const { rows } = await cliente.query<ProductoPanel>(
    `SELECT p.id, p.nombre, p.cooperativa_id, c.nombre AS cooperativa_nombre, p.stock
     FROM productos p JOIN cooperativas c ON c.id = p.cooperativa_id
     WHERE p.activo AND ($1::integer IS NULL OR p.cooperativa_id = $1)
     ORDER BY p.stock, p.nombre, p.id`, [filtro],
  );
  return rows;
}

type PedidoPanelPersistido = Pick<CabeceraPersistida, 'id' | 'cooperativa_id' | 'fecha_creacion' | 'estado' | 'total'>
  & { cooperativa_nombre: string };

export async function listarPedidosPanel(cliente: PoolClient, filtro: number | null) {
  const { rows } = await cliente.query<PedidoPanelPersistido>(
    `SELECT p.id, p.cooperativa_id, c.nombre AS cooperativa_nombre, p.fecha_creacion, p.estado, p.total
     FROM pedidos p JOIN cooperativas c ON c.id = p.cooperativa_id
     WHERE $1::integer IS NULL OR p.cooperativa_id = $1
     ORDER BY p.fecha_creacion DESC, p.id DESC`, [filtro],
  );
  return rows;
}
