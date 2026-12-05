import type { ManejadorApi } from '../types/autenticacion.js';
import { MAXIMO_ENTERO } from '../types/pedido.js';
import type { DatosProducto } from '../types/producto.js';
import { camposExactos, entradaInvalida, esObjeto } from './validacion.middleware.js';

function validarStock(stock: unknown): number {
  if (typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0 || stock > MAXIMO_ENTERO) {
    entradaInvalida('El stock debe ser un entero entre 0 y 2147483647');
  }
  return stock;
}

function validarDatos({ nombre, precio, stock }: Record<string, unknown>): DatosProducto {
  if (typeof nombre !== 'string' || nombre.includes('\0') || nombre.trim().length < 1 || nombre.trim().length > 120) {
    entradaInvalida('El nombre debe tener entre 1 y 120 caracteres');
  }
  if (typeof precio !== 'number' || !/^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(String(precio))) {
    entradaInvalida('El precio debe ser no negativo, hasta 9999999999.99 y con hasta dos decimales');
  }
  return { nombre: nombre.trim(), precio: String(precio), stock: validarStock(stock) };
}

export const validarAltaProducto: ManejadorApi<unknown, { datosProducto: DatosProducto }> = (req, res, next) => {
  if (!esObjeto(req.body) || !camposExactos(req.body, ['nombre', 'precio', 'stock'])) {
    entradaInvalida('Se requieren únicamente nombre, precio y stock');
  }
  res.locals.datosProducto = validarDatos(req.body);
  next();
};

export const validarEdicionProducto: ManejadorApi<
  unknown, { datosProducto: DatosProducto; stockEsperado: number }
> = (req, res, next) => {
  if (!esObjeto(req.body) || !camposExactos(req.body, ['nombre', 'precio', 'stock', 'stockEsperado'])) {
    entradaInvalida('Se requieren nombre, precio, stock y stockEsperado');
  }
  res.locals.datosProducto = validarDatos(req.body);
  res.locals.stockEsperado = validarStock(req.body.stockEsperado);
  next();
};
