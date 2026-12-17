import { Router } from 'express';
import {
  actualizarEstadoPedido, confirmarPedidoComprador, consultarPedido, listarPedidosUsuario, registrarPedido,
} from '../controllers/pedidos.controller.js';
import { autenticar } from '../middlewares/autenticacion.middleware.js';
import { autorizarConsumidor, autorizarCooperativa } from '../middlewares/autorizacion.middleware.js';
import { validarEstadoPedido, validarListadoPedidos, validarPedido } from '../middlewares/validacionPedido.middleware.js';
import { cuerpoJson, usarErrorEstructurado } from '../middlewares/validacion.middleware.js';
import type { ManejadorListadoPedidos } from '../types/pedido.js';

const autorizarListado: ManejadorListadoPedidos<unknown> = (req, res, next) =>
  res.locals.paginacion ? autorizarConsumidor(req, res, next) : next();

export const pedidosRouter = Router();
pedidosRouter.post('/pedidos',
  usarErrorEstructurado, autenticar, autorizarConsumidor, ...cuerpoJson, validarPedido, registrarPedido,
);
pedidosRouter.get('/pedidos', usarErrorEstructurado, autenticar, validarListadoPedidos, autorizarListado, listarPedidosUsuario);
pedidosRouter.get('/pedidos/:id', usarErrorEstructurado, autenticar, consultarPedido);
pedidosRouter.post('/pedidos/:id/confirmacion',
  usarErrorEstructurado, autenticar, autorizarConsumidor, confirmarPedidoComprador,
);
pedidosRouter.patch('/pedidos/:id/estado',
  usarErrorEstructurado, autenticar, autorizarCooperativa, ...cuerpoJson, validarEstadoPedido, actualizarEstadoPedido,
);
