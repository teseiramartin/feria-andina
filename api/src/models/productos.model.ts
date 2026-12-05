import { consultar } from '../config/basedatos.js';
import type { PoolClient } from 'pg';
import {
  PRODUCTOS_POR_PAGINA, type ConsultaCatalogo, type DatosProducto, type Producto, type ProductoPropio,
} from '../types/producto.js';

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

export async function buscarProductosPedido(
  cliente: PoolClient, ids: number[], bloquear = false,
): Promise<ProductoPedido[]> {
  const seleccion = `SELECT id, cooperativa_id, activo, precio, stock FROM productos
     WHERE id = ANY($1::integer[]) ORDER BY id`;
  const resultado = await cliente.query<ProductoPedido>(
    bloquear ? seleccion + ' FOR UPDATE' : seleccion, [ids],
  );
  return resultado.rows;
}

export async function descontarStock(
  cliente: PoolClient, cooperativaId: number, productoId: number, cantidad: number,
): Promise<boolean> {
  const resultado = await cliente.query(
    `UPDATE productos SET stock = stock - $3
     WHERE id = $1 AND cooperativa_id = $2 AND activo AND stock >= $3`,
    [productoId, cooperativaId, cantidad],
  );
  return resultado.rowCount === 1;
}

type FilaProductoPropio = FilaProducto & Pick<ProductoPropio, 'activo'>;

function convertirProducto<Fila extends FilaProducto>(fila: Fila): Omit<Fila, 'precio'> & { precio: number } {
  const precio = Number(fila.precio);
  if (!Number.isFinite(precio) || precio < 0) {
    throw new Error('Precio inválido en la base de datos');
  }
  return { ...fila, precio };
}

export async function listarProductosPropios(cooperativaId: number): Promise<ProductoPropio[]> {
  const filas = await consultar<FilaProductoPropio>(
    `SELECT id, nombre, precio, stock, activo FROM productos
     WHERE cooperativa_id = $1 ORDER BY nombre ASC, id ASC`, [cooperativaId],
  );
  return filas.map(convertirProducto);
}

export async function insertarProducto(cooperativaId: number, datos: DatosProducto): Promise<ProductoPropio> {
  const [fila] = await consultar<FilaProductoPropio>(
    `INSERT INTO productos (cooperativa_id, nombre, precio, stock) VALUES ($1, $2, $3, $4)
     RETURNING id, nombre, precio, stock, activo`, [cooperativaId, datos.nombre, datos.precio, datos.stock],
  );
  if (!fila) throw new Error('No se pudo persistir el producto');
  return convertirProducto(fila);
}

export async function actualizarProducto(
  cooperativaId: number, id: number, datos: DatosProducto, stockEsperado: number,
): Promise<ProductoPropio | undefined> {
  const [fila] = await consultar<FilaProductoPropio>(
    `UPDATE productos SET nombre = $3, precio = $4, stock = $5
     WHERE id = $1 AND cooperativa_id = $2 AND activo AND stock = $6
     RETURNING id, nombre, precio, stock, activo`, [id, cooperativaId, datos.nombre, datos.precio, datos.stock, stockEsperado],
  );
  return fila && convertirProducto(fila);
}

export async function existeProductoPropioActivo(cooperativaId: number, id: number): Promise<boolean> {
  const [fila] = await consultar<{ existe: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM productos WHERE id = $1 AND cooperativa_id = $2 AND activo) AS existe`,
    [id, cooperativaId],
  );
  return fila?.existe === true;
}

export async function desactivarProducto(cooperativaId: number, id: number): Promise<boolean> {
  const filas = await consultar<{ id: number }>(
    'UPDATE productos SET activo = false WHERE id = $1 AND cooperativa_id = $2 AND activo RETURNING id',
    [id, cooperativaId],
  );
  return filas.length === 1;
}

/** Retorna exclusivamente el DTO del catálogo; no filtra productos sin stock. */
export async function listarProductos({ cooperativaId, pagina }: ConsultaCatalogo): Promise<Producto[]> {
  const filas = await consultar<FilaProducto>(
    `SELECT id, nombre, precio, stock
     FROM productos
     WHERE cooperativa_id = $1 AND activo
       AND EXISTS (SELECT 1 FROM cooperativas WHERE id = $1 AND activa)
     ORDER BY nombre ASC, id ASC
     LIMIT $2 OFFSET $3`,
    [cooperativaId, PRODUCTOS_POR_PAGINA, (pagina - 1) * PRODUCTOS_POR_PAGINA],
  );

  return filas.map((fila) => {
    const { id, nombre, precio, stock } = convertirProducto(fila);
    return { id, nombre, precio, stock };
  });
}
