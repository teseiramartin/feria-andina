import { Router, json } from 'express';
import { registrarPedido } from '../controllers/pedidos.controller.js';
import { autenticarPedido } from '../middlewares/autenticacion.middleware.js';
import { autorizarConsumidor } from '../middlewares/autorizacion.middleware.js';
import { exigirJsonPedido, validarPedido } from '../middlewares/validacionPedido.middleware.js';

export const pedidosRouter = Router();
pedidosRouter.post('/pedidos',
  (_req, res, next) => { res.locals.esPedido = true; next(); },
  autenticarPedido, autorizarConsumidor, exigirJsonPedido,
  json({ limit: '16kb', strict: true, inflate: false }), validarPedido, registrarPedido,
);
