import { obtenerPedidosPanel, obtenerProductosPanel, obtenerResumenPanel } from '../services/administrador.service.js';
import type { ManejadorPanel, PedidoPanel, ProductoPanel, ResumenPanel } from '../types/administrador.js';

export const consultarResumenPanel: ManejadorPanel<ResumenPanel> = async (_req, res) => {
  res.json(await obtenerResumenPanel(res.locals.filtroCooperativa));
};

export const consultarProductosPanel: ManejadorPanel<ProductoPanel[]> = async (_req, res) => {
  res.json(await obtenerProductosPanel(res.locals.filtroCooperativa));
};

export const consultarPedidosPanel: ManejadorPanel<PedidoPanel[]> = async (_req, res) => {
  res.json(await obtenerPedidosPanel(res.locals.filtroCooperativa));
};
