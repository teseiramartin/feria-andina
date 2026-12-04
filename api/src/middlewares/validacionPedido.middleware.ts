import { MAXIMO_ENTERO, MAXIMO_ITEMS, type ManejadorPedido, type NuevoPedido } from '../types/pedido.js';
import { validarCantidad } from '../services/stock.service.js';
import { ErrorPedido } from '../utils/errores.js';

function invalido(mensaje: string): never {
  throw new ErrorPedido(400, 'VALIDACION_ENTRADA', mensaje);
}

function objeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function camposExactos(valor: Record<string, unknown>, campos: string[]): boolean {
  return Object.keys(valor).length === campos.length && campos.every((campo) => Object.hasOwn(valor, campo));
}

function identificador(valor: unknown): number {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 1 || valor > MAXIMO_ENTERO) {
    invalido('Los identificadores deben ser enteros positivos válidos');
  }
  return valor;
}

export function validarEntradaPedido(valor: unknown): NuevoPedido {
  if (!objeto(valor) || !camposExactos(valor, ['cooperativa_id', 'items'])) {
    invalido('Se requieren únicamente cooperativa_id e items');
  }
  const cooperativa_id = identificador(valor.cooperativa_id);
  if (!Array.isArray(valor.items) || valor.items.length < 1 || valor.items.length > MAXIMO_ITEMS) {
    invalido('El pedido debe contener entre 1 y 100 ítems');
  }
  const identificadores = new Set<number>();
  const items = valor.items.map((item: unknown) => {
    if (!objeto(item) || !camposExactos(item, ['producto_id', 'cantidad'])) {
      invalido('Cada ítem debe contener únicamente producto_id y cantidad');
    }
    const producto_id = identificador(item.producto_id);
    const cantidad = validarCantidad(item.cantidad);
    if (identificadores.has(producto_id)) invalido('No se permiten productos duplicados en el pedido');
    identificadores.add(producto_id);
    return { producto_id, cantidad };
  });
  return { cooperativa_id, items };
}

export const exigirJsonPedido: ManejadorPedido = (req, _res, next) => {
  if (!req.is('application/json')) {
    throw new ErrorPedido(415, 'FORMATO_NO_ADMITIDO', 'Se requiere application/json');
  }
  next();
};

export const validarPedido: ManejadorPedido = (req, res, next) => {
  res.locals.entrada = validarEntradaPedido(req.body);
  next();
};
