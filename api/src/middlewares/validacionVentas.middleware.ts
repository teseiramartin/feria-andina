import type { ManejadorApi } from '../types/autenticacion.js';
import { entradaInvalida } from './validacion.middleware.js';

export const validarMesDeVentas: ManejadorApi<unknown, { mesVentas: string | null }> = (req, res, next) => {
  const mes = req.query.mes;
  if (mes !== undefined && (typeof mes !== 'string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(mes))) {
    entradaInvalida('El mes debe tener formato AAAA-MM');
  }
  res.locals.mesVentas = mes ?? null;
  next();
};
