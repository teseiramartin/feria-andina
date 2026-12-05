import { Router } from 'express';
import {
  editarProducto, eliminarProducto, listarProductosDeCooperativa, obtenerProductos, registrarProducto,
} from '../controllers/productos.controller.js';
import { autenticar } from '../middlewares/autenticacion.middleware.js';
import { autorizarCooperativa } from '../middlewares/autorizacion.middleware.js';
import { cuerpoJson, usarErrorEstructurado } from '../middlewares/validacion.middleware.js';
import { validarCatalogo } from '../middlewares/validacionCatalogo.middleware.js';
import { validarAltaProducto, validarEdicionProducto } from '../middlewares/validacionProducto.middleware.js';

export const productosRouter = Router();
productosRouter.get('/productos', validarCatalogo, obtenerProductos);
const accesoCooperativa = [usarErrorEstructurado, autenticar, autorizarCooperativa];
productosRouter.get('/cooperativa/productos', ...accesoCooperativa, listarProductosDeCooperativa);
productosRouter.post('/cooperativa/productos', ...accesoCooperativa, ...cuerpoJson, validarAltaProducto, registrarProducto);
productosRouter.put('/cooperativa/productos/:id', ...accesoCooperativa, ...cuerpoJson, validarEdicionProducto, editarProducto);
productosRouter.delete('/cooperativa/productos/:id', ...accesoCooperativa, eliminarProducto);
