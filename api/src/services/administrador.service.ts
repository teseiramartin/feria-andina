import type { PoolClient } from 'pg';
import { enTransaccion } from '../config/basedatos.js';
import {
  contarPedidosPanel, contarProductosPanel, listarOpcionesPanel, listarPedidosPanel, listarProductosPanel,
} from '../models/administrador.model.js';
import { buscarCooperativaPedido } from '../models/cooperativas.model.js';
import type { PedidoPanel, ProductoPanel, ResumenPanel } from '../types/administrador.js';
import { ErrorPedido } from '../utils/errores.js';
import { aNumero } from '../utils/importes.js';
import { estadoVisible } from './pedidos.service.js';

// La existencia del filtro y los datos de cada respuesta se leen en la misma instantánea.
function consultarPanel<T>(filtro: number | null, consultar: (cliente: PoolClient, id: number | null) => Promise<T>) {
  return enTransaccion(async (cliente) => {
    if (filtro !== null && !(await buscarCooperativaPedido(cliente, filtro))) {
      throw new ErrorPedido(404, 'NO_ENCONTRADO', 'Cooperativa no encontrada');
    }
    return consultar(cliente, filtro);
  });
}

export function obtenerResumenPanel(filtro: number | null): Promise<ResumenPanel> {
  return consultarPanel(filtro, async (cliente, id) => {
    const cooperativas = await listarOpcionesPanel(cliente);
    const productos = await contarProductosPanel(cliente, id);
    const pedidos: ResumenPanel['pedidos'] = { pendiente: 0, recibido: 0, preparado: 0, entregado: 0, cancelado: 0 };
    for (const { estado, cantidad } of await contarPedidosPanel(cliente, id)) {
      pedidos[estadoVisible(estado)] += cantidad;
    }
    return { cooperativas, ...productos, pedidos };
  });
}

export function obtenerProductosPanel(filtro: number | null): Promise<ProductoPanel[]> {
  return consultarPanel(filtro, listarProductosPanel);
}

export function obtenerPedidosPanel(filtro: number | null): Promise<PedidoPanel[]> {
  return consultarPanel(filtro, async (cliente, id) => {
    const filas = await listarPedidosPanel(cliente, id);
    return filas.map((fila) => ({
      ...fila, estado: estadoVisible(fila.estado), fecha_creacion: fila.fecha_creacion.toISOString(), total: aNumero(fila.total),
    }));
  });
}
