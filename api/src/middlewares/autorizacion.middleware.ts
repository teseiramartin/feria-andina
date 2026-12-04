import type { ManejadorPedido } from '../types/pedido.js';
import { ErrorPedido } from '../utils/errores.js';

export const autorizarConsumidor: ManejadorPedido = (_req, res, next) => {
  if (res.locals.usuario.rol !== 'consumidor') {
    throw new ErrorPedido(403, 'NO_AUTORIZADO', 'Solo un consumidor puede crear pedidos');
  }
  next();
};
