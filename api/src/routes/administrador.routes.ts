import { Router } from 'express';
import {
  consultarPedidosPanel, consultarProductosPanel, consultarResumenPanel,
} from '../controllers/administrador.controller.js';
import { autenticar } from '../middlewares/autenticacion.middleware.js';
import { autorizarAdministrador } from '../middlewares/autorizacion.middleware.js';
import { usarErrorEstructurado } from '../middlewares/validacion.middleware.js';
import { validarFiltroAdministrador } from '../middlewares/validacionAdministrador.middleware.js';

export const administradorRouter = Router();
const accesoPanel = [usarErrorEstructurado, autenticar, autorizarAdministrador, validarFiltroAdministrador];
administradorRouter.get('/admin/resumen', ...accesoPanel, consultarResumenPanel);
administradorRouter.get('/admin/productos', ...accesoPanel, consultarProductosPanel);
administradorRouter.get('/admin/pedidos', ...accesoPanel, consultarPedidosPanel);
