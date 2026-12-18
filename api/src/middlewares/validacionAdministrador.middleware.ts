import type { ManejadorPanel } from '../types/administrador.js';
import { entradaInvalida, validarIdRuta } from './validacion.middleware.js';

export const validarFiltroAdministrador: ManejadorPanel = (req, res, next) => {
  const consulta = req.query;
  if (Object.keys(consulta).some((campo) => campo !== 'cooperativaId')) {
    entradaInvalida('El único filtro admitido es cooperativaId');
  }
  res.locals.filtroCooperativa = consulta.cooperativaId === undefined ? null : validarIdRuta(consulta.cooperativaId);
  next();
};
