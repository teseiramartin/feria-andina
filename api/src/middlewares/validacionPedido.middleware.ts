import type { ManejadorApi } from '../types/autenticacion.js';
import {
  MAXIMO_ENTERO, MAXIMO_ITEMS, PEDIDOS_POR_PAGINA, type EstadoGestion,
  type ManejadorListadoPedidos, type ManejadorPedido, type NuevoPedido,
} from '../types/pedido.js';
import { validarCantidad } from '../services/stock.service.js';
import { camposExactos, entradaInvalida as invalido, esObjeto as objeto, validarIdRuta } from './validacion.middleware.js';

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

export const validarPedido: ManejadorPedido = (req, res, next) => {
  res.locals.entrada = validarEntradaPedido(req.body);
  next();
};

export const validarListadoPedidos: ManejadorListadoPedidos = (req, res, next) => {
  const consulta = req.query;
  if (Object.keys(consulta).length === 0) {
    res.locals.paginacion = null;
    return next();
  }
  if (consulta.limite !== String(PEDIDOS_POR_PAGINA)
    || (!camposExactos(consulta, ['limite']) && !camposExactos(consulta, ['limite', 'cursor']))) {
    invalido(`El historial admite únicamente limite=${PEDIDOS_POR_PAGINA} y un cursor opcional`);
  }
  res.locals.paginacion = { cursor: consulta.cursor === undefined ? null : validarIdRuta(consulta.cursor) };
  next();
};

export const validarEstadoPedido: ManejadorApi<unknown, { estadoPedido: EstadoGestion }> = (req, res, next) => {
  const cuerpo = req.body;
  if (!objeto(cuerpo) || !camposExactos(cuerpo, ['estado'])
    || (cuerpo.estado !== 'preparado' && cuerpo.estado !== 'entregado')) {
    invalido('El estado debe ser preparado o entregado');
  }
  res.locals.estadoPedido = cuerpo.estado;
  next();
};
