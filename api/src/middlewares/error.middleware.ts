import type { ErrorRequestHandler } from 'express';
import type { RespuestaError } from '../types/producto.js';
import { ErrorHttp } from '../utils/errores.js';

export const manejarError: ErrorRequestHandler<
  Record<string, string>, RespuestaError, unknown, Record<string, unknown>
> = (error: unknown, _req, res, _next) => {
  if (error instanceof ErrorHttp) {
    res.status(error.estado).json({ error: error.message });
    return;
  }
  // No volcar errores del driver: pueden contener SQL o datos de conexión.
  console.error('Error interno al consultar el catálogo');
  res.status(500).json({ error: 'Error interno del servidor' });
};
