import type { ErrorRequestHandler } from 'express';
import type { RespuestaError } from '../types/producto.js';
import type { RespuestaErrorPedido } from '../types/pedido.js';
import { ErrorHttp, ErrorPedido } from '../utils/errores.js';

export const manejarError: ErrorRequestHandler<
  Record<string, string>, RespuestaError | RespuestaErrorPedido, unknown, Record<string, unknown>
> = (error: unknown, _req, res, _next) => {
  if (error instanceof ErrorPedido) {
    res.status(error.estado).json({ error: { codigo: error.codigo, mensaje: error.message } });
    return;
  }
  if (res.locals.errorEstructurado === true) {
    const tipo = typeof error === 'object' && error !== null && 'type' in error ? error.type : undefined;
    if (tipo === 'entity.parse.failed' || tipo === 'entity.too.large' || tipo === 'encoding.unsupported'
      || tipo === 'charset.unsupported' || tipo === 'request.size.invalid' || tipo === 'request.aborted') {
      const estado = tipo === 'entity.too.large' ? 413
        : tipo === 'encoding.unsupported' || tipo === 'charset.unsupported' ? 415 : 400;
      res.status(estado).json({ error: { codigo: 'VALIDACION_ENTRADA', mensaje: 'Cuerpo JSON inválido o no admitido' } });
      return;
    }
    console.error('Error interno al procesar la solicitud');
    res.status(500).json({ error: { codigo: 'ERROR_INTERNO', mensaje: 'Error interno del servidor' } });
    return;
  }
  if (error instanceof ErrorHttp) {
    res.status(error.estado).json({ error: error.message });
    return;
  }
  // No volcar errores del driver: pueden contener SQL o datos de conexión.
  console.error('Error interno al consultar el catálogo');
  res.status(500).json({ error: 'Error interno del servidor' });
};
