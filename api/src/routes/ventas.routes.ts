import { Router } from 'express';
import { listarVentas } from '../controllers/ventas.controller.js';
import { autenticar } from '../middlewares/autenticacion.middleware.js';
import { autorizarCooperativa } from '../middlewares/autorizacion.middleware.js';
import { usarErrorEstructurado } from '../middlewares/validacion.middleware.js';
import { validarMesDeVentas } from '../middlewares/validacionVentas.middleware.js';

export const ventasRouter = Router();
ventasRouter.get('/cooperativa/ventas', usarErrorEstructurado, autenticar, autorizarCooperativa, validarMesDeVentas, listarVentas);
