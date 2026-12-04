import { Router } from 'express';
import { obtenerProductos } from '../controllers/productos.controller.js';
import { validarCatalogo } from '../middlewares/validacionCatalogo.middleware.js';

export const productosRouter = Router();
productosRouter.get('/productos', validarCatalogo, obtenerProductos);
