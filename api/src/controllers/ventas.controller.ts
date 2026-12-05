import { obtenerVentasPorProductoMes } from '../services/ventas.service.js';
import type { ManejadorApi } from '../types/autenticacion.js';
import type { VentaPorProductoMes } from '../types/venta.js';

export const listarVentas: ManejadorApi<VentaPorProductoMes[], { mesVentas: string | null }> = async (_req, res) => {
  const { cooperativaId, mesVentas } = res.locals;
  res.json(await obtenerVentasPorProductoMes(cooperativaId, mesVentas));
};
