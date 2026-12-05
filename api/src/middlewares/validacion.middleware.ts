import { json } from 'express';
import type { ManejadorApi } from '../types/autenticacion.js';
import { MAXIMO_ENTERO } from '../types/pedido.js';
import { ErrorPedido } from '../utils/errores.js';

export const usarErrorEstructurado: ManejadorApi = (_req, res, next) => {
  res.locals.errorEstructurado = true;
  next();
};

const exigirJson: ManejadorApi = (req, _res, next) => {
  if (!req.is('application/json')) {
    throw new ErrorPedido(415, 'FORMATO_NO_ADMITIDO', 'Se requiere application/json');
  }
  next();
};

export const cuerpoJson = [exigirJson, json({ limit: '16kb', strict: true, inflate: false })];

export function entradaInvalida(mensaje: string): never {
  throw new ErrorPedido(400, 'VALIDACION_ENTRADA', mensaje);
}

export function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

export function camposExactos(valor: Record<string, unknown>, campos: string[]): boolean {
  return Object.keys(valor).length === campos.length && campos.every((campo) => Object.hasOwn(valor, campo));
}

export function validarIdRuta(valor: unknown): number {
  if (typeof valor !== 'string' || !/^[1-9]\d*$/.test(valor)
    || !Number.isSafeInteger(Number(valor)) || Number(valor) > MAXIMO_ENTERO) {
    entradaInvalida('El identificador debe ser un entero positivo válido');
  }
  return Number(valor);
}
