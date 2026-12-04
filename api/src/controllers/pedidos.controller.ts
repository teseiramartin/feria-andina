import { crearPedido } from '../services/pedidos.service.js';
import type { ManejadorPedido } from '../types/pedido.js';

export const registrarPedido: ManejadorPedido = async (_req, res) => {
  const pedido = await crearPedido(res.locals.entrada, res.locals.usuario.id);
  res.status(201).json(pedido);
};
