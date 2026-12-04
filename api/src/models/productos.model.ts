import { consultar } from '../config/basedatos.js';
import type { PoolClient } from 'pg';
import { PRODUCTOS_POR_PAGINA, type ConsultaCatalogo, type Producto } from '../types/producto.js';

interface FilaProducto extends Omit<Producto, 'precio'> {
  precio: string | number;
}

export interface ProductoPedido {
  id: number;
  cooperativa_id: number;
  activo: boolean;
  precio: string;
  stock: number;
}

export async function buscarProductosPedido(cliente: PoolClient, ids: number[]): Promise<ProductoPedido[]> {
  const resultado = await cliente.query<ProductoPedido>(
    `SELECT id, cooperativa_id, activo, precio, stock FROM productos
     WHERE id = ANY($1::integer[]) ORDER BY id`, [ids],
  );
  return resultado.rows;
}

/** Retorna exclusivamente el DTO del catálogo; no filtra productos sin stock. */
export async function listarProductos({ cooperativaId, pagina }: ConsultaCatalogo): Promise<Producto[]> {
  const filas = await consultar<FilaProducto>(
    `SELECT id, nombre, precio, stock
     FROM productos
     WHERE cooperativa_id = $1
     ORDER BY nombre ASC, id ASC
     LIMIT $2 OFFSET $3`,
    [cooperativaId, PRODUCTOS_POR_PAGINA, (pagina - 1) * PRODUCTOS_POR_PAGINA],
  );

  return filas.map((fila) => {
    // PostgreSQL NUMERIC llega normalmente como string; el JSON publica number.
    const precio = Number(fila.precio);
    if (!Number.isFinite(precio) || precio < 0) {
      throw new Error('Precio inválido en la base de datos');
    }
    return { id: fila.id, nombre: fila.nombre, precio, stock: fila.stock };
  });
}
