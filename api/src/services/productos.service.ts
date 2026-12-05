import { existeCooperativaActiva } from '../models/cooperativas.model.js';
import {
  actualizarProducto, desactivarProducto, existeProductoPropioActivo, insertarProducto,
  listarProductos, listarProductosPropios,
} from '../models/productos.model.js';
import type { ConsultaCatalogo, DatosProducto, Producto, ProductoPropio } from '../types/producto.js';
import { ErrorHttp, ErrorPedido } from '../utils/errores.js';

export async function obtenerCatalogo(consulta: ConsultaCatalogo): Promise<Producto[]> {
  if (!(await existeCooperativaActiva(consulta.cooperativaId))) {
    throw new ErrorHttp(404, 'Cooperativa no encontrada');
  }
  return listarProductos(consulta);
}

export function obtenerProductosPropios(cooperativaId: number): Promise<ProductoPropio[]> {
  return listarProductosPropios(cooperativaId);
}

export function crearProductoPropio(cooperativaId: number, datos: DatosProducto): Promise<ProductoPropio> {
  return insertarProducto(cooperativaId, datos);
}

function productoNoEncontrado(): ErrorPedido {
  return new ErrorPedido(404, 'NO_ENCONTRADO', 'Producto no encontrado');
}

export async function editarProductoPropio(
  cooperativaId: number, id: number, datos: DatosProducto, stockEsperado: number,
): Promise<ProductoPropio> {
  const producto = await actualizarProducto(cooperativaId, id, datos, stockEsperado);
  if (producto) return producto;
  if (!(await existeProductoPropioActivo(cooperativaId, id))) throw productoNoEncontrado();
  throw new ErrorPedido(409, 'STOCK_MODIFICADO', 'El stock cambió. Actualizá el producto antes de guardar');
}

export async function darDeBajaProducto(cooperativaId: number, id: number): Promise<void> {
  if (!(await desactivarProducto(cooperativaId, id))) throw productoNoEncontrado();
}
