import type { ManejadorApi } from '../types/autenticacion.js';
import { ErrorPedido } from '../utils/errores.js';

export const autorizarConsumidor: ManejadorApi = (_req, res, next) => {
  if (res.locals.usuario.rol !== 'consumidor') {
    throw new ErrorPedido(403, 'NO_AUTORIZADO', 'Se requiere una cuenta de consumidor');
  }
  next();
};

export const autorizarCooperativa: ManejadorApi = (_req, res, next) => {
  const { rol, cooperativa_id } = res.locals.usuario;
  if (rol !== 'cooperativa' || cooperativa_id === null) {
    throw new ErrorPedido(403, 'NO_AUTORIZADO', 'Se requiere una cuenta asociada a una cooperativa activa');
  }
  res.locals.cooperativaId = cooperativa_id;
  next();
};

export const autorizarAdministrador: ManejadorApi = (_req, res, next) => {
  const { rol, cooperativa_id } = res.locals.usuario;
  if (rol !== 'administrador' || cooperativa_id !== null) {
    throw new ErrorPedido(403, 'NO_AUTORIZADO', 'Se requiere una cuenta administradora');
  }
  next();
};
