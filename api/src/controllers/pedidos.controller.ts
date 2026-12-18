import { validarIdRuta } from '../middlewares/validacion.middleware.js';
import {
  confirmarPedido, crearPedido, gestionarEstadoPedido, obtenerHistorialConsumidor, obtenerPedido, obtenerPedidos,
} from '../services/pedidos.service.js';
import type { ManejadorApi } from '../types/autenticacion.js';
import type { EstadoGestion, ManejadorListadoPedidos, ManejadorPedido, PedidoConsultado } from '../types/pedido.js';

export const registrarPedido: ManejadorPedido = async (_req, res) => {
  const pedido = await crearPedido(res.locals.entrada, res.locals.usuario.id);
  res.status(201).json(pedido);
};

export const listarPedidosUsuario: ManejadorListadoPedidos = async (_req, res) => {
  const { usuario, paginacion } = res.locals;
  res.json(paginacion ? await obtenerHistorialConsumidor(usuario.id, paginacion.cursor) : await obtenerPedidos(usuario));
};

export const consultarPedido: ManejadorApi<PedidoConsultado> = async (req, res) => {
  res.json(await obtenerPedido(validarIdRuta(req.params.id), res.locals.usuario));
};

export const confirmarPedidoComprador: ManejadorApi<PedidoConsultado> = async (req, res) => {
  res.json(await confirmarPedido(validarIdRuta(req.params.id), res.locals.usuario.id));
};

export const actualizarEstadoPedido: ManejadorApi<PedidoConsultado, { estadoPedido: EstadoGestion }> = async (req, res) => {
  res.json(await gestionarEstadoPedido(validarIdRuta(req.params.id), res.locals.cooperativaId, res.locals.estadoPedido));
};
