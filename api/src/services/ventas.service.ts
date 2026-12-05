import { consultarVentasPorProductoMes } from '../models/ventas.model.js';
import type { VentaPorProductoMes } from '../types/venta.js';

export function obtenerVentasPorProductoMes(cooperativaId: number, mes: string | null): Promise<VentaPorProductoMes[]> {
  return consultarVentasPorProductoMes(cooperativaId, mes === null ? null : `${mes}-01`);
}
