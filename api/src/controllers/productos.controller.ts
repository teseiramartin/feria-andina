import type { ManejadorCatalogo } from '../middlewares/validacionCatalogo.middleware.js';
import { validarIdRuta } from '../middlewares/validacion.middleware.js';
import {
  crearProductoPropio, darDeBajaProducto, editarProductoPropio, obtenerCatalogo, obtenerProductosPropios,
} from '../services/productos.service.js';
import type { ManejadorApi } from '../types/autenticacion.js';
import type { DatosProducto, ProductoPropio } from '../types/producto.js';

/** GET /productos?cooperativaId=1&pagina=1: catálogo público, sin autenticación en M3. */
export const obtenerProductos: ManejadorCatalogo = async (_req, res) => {
  res.json(await obtenerCatalogo(res.locals.consulta));
};

export const listarProductosDeCooperativa: ManejadorApi<ProductoPropio[]> = async (_req, res) => {
  res.json(await obtenerProductosPropios(res.locals.cooperativaId));
};

export const registrarProducto: ManejadorApi<ProductoPropio, { datosProducto: DatosProducto }> = async (_req, res) => {
  res.status(201).json(await crearProductoPropio(res.locals.cooperativaId, res.locals.datosProducto));
};

export const editarProducto: ManejadorApi<ProductoPropio, { datosProducto: DatosProducto; stockEsperado: number }>
  = async (req, res) => {
    const id = validarIdRuta(req.params.id);
    const { cooperativaId, datosProducto, stockEsperado } = res.locals;
    res.json(await editarProductoPropio(cooperativaId, id, datosProducto, stockEsperado));
  };

export const eliminarProducto: ManejadorApi = async (req, res) => {
  await darDeBajaProducto(res.locals.cooperativaId, validarIdRuta(req.params.id));
  res.status(204).end();
};
