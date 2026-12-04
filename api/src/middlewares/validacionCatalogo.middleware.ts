import type { RequestHandler } from 'express';
import { PRODUCTOS_POR_PAGINA, type ConsultaCatalogo, type Producto, type RespuestaError } from '../types/producto.js';
import { ErrorHttp } from '../utils/errores.js';

export type ManejadorCatalogo = RequestHandler<
  Record<string, string>,
  Producto[] | RespuestaError,
  unknown,
  Record<string, unknown>,
  { consulta: ConsultaCatalogo }
>;

function enteroPositivo(valor: unknown, mensaje: string, maximo: number): number {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) {
    throw new ErrorHttp(400, mensaje);
  }
  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero < 1 || numero > maximo) {
    throw new ErrorHttp(400, mensaje);
  }
  return numero;
}

export const validarCatalogo: ManejadorCatalogo = (req, res, next) => {
  const cooperativaId = enteroPositivo(req.query.cooperativaId, 'cooperativaId inválido', 2147483647);
  const pagina = req.query.pagina === undefined
    ? 1
    : enteroPositivo(req.query.pagina, 'pagina inválida', Math.floor(Number.MAX_SAFE_INTEGER / PRODUCTOS_POR_PAGINA));
  res.locals.consulta = { cooperativaId, pagina };
  next();
};
