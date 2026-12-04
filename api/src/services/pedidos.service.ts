import { enTransaccion } from '../config/basedatos.js';
import { buscarCooperativaPedido } from '../models/cooperativas.model.js';
import { buscarProductosPedido, type ProductoPedido } from '../models/productos.model.js';
import { insertarPedido, insertarDetalle } from '../models/pedidos.model.js';
import type { DetallePedido, ItemNuevoPedido, NuevoPedido, Pedido } from '../types/pedido.js';
import { ErrorPedido } from '../utils/errores.js';
import { aCentavos, aDecimal, aNumero, validarTotal } from '../utils/importes.js';
import { validarDisponibilidad } from './stock.service.js';

function prepararLineasPedido(
  items: ItemNuevoPedido[],
  productos: ProductoPedido[],
  cooperativaId: number,
): { item: ItemNuevoPedido; precio: string }[] {
  const porId = new Map(productos.map((producto) => [producto.id, producto]));
  return items.map((item) => {
    const producto = porId.get(item.producto_id);
    if (!producto) throw new Error('Producto ausente tras verificar existencia');
    if (producto.cooperativa_id !== cooperativaId) {
      throw new ErrorPedido(409, 'COOPERATIVA_DISTINTA', 'El producto pertenece a otra cooperativa');
    }
    if (!producto.activo) throw new ErrorPedido(409, 'ENTIDAD_INACTIVA', 'El producto está inactivo');
    validarDisponibilidad(producto.stock, item.cantidad);
    return { item, precio: producto.precio };
  });
}

function construirRespuestaPedido(
  pedido: Awaited<ReturnType<typeof insertarPedido>>,
  items: DetallePedido[],
): Pedido {
  return {
    ...pedido, total: aNumero(pedido.total), items,
    fecha_creacion: pedido.fecha_creacion.toISOString(),
    fecha_actualizacion: pedido.fecha_actualizacion.toISOString(),
  };
}

export async function crearPedido(entrada: NuevoPedido, consumidorId: number): Promise<Pedido> {
  return enTransaccion(async (cliente) => {
    const cooperativa = await buscarCooperativaPedido(cliente, entrada.cooperativa_id);
    const productos = await buscarProductosPedido(cliente, entrada.items.map((item) => item.producto_id));
    if (!cooperativa || productos.length !== entrada.items.length) {
      throw new ErrorPedido(404, 'NO_ENCONTRADO', 'Cooperativa o producto no encontrado');
    }
    if (!cooperativa.activa) {
      throw new ErrorPedido(409, 'ENTIDAD_INACTIVA', 'La cooperativa está inactiva');
    }
    const lineas = prepararLineasPedido(entrada.items, productos, entrada.cooperativa_id);
    const total = lineas.reduce((suma, linea) => suma + aCentavos(linea.precio) * BigInt(linea.item.cantidad), 0n);
    validarTotal(total);
    const pedido = await insertarPedido(cliente, entrada, consumidorId, aDecimal(total));
    const items = [];
    for (const linea of lineas) {
      const detalle = await insertarDetalle(cliente, pedido.id, linea.item, linea.precio);
      items.push({ ...detalle, precio_unitario: aNumero(detalle.precio_unitario) });
    }
    return construirRespuestaPedido(pedido, items);
  });
}
