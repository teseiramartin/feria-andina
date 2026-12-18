import { enTransaccion } from '../config/basedatos.js';
import { buscarCooperativaPedido } from '../models/cooperativas.model.js';
import { buscarProductosPedido, descontarStock, type ProductoPedido } from '../models/productos.model.js';
import {
  buscarCabeceraPedido, guardarEstadoPedido, insertarPedido, insertarDetalle, listarCabecerasPedido,
  listarDetallesPedido, listarHistorialConsumidor, type CabeceraPersistida, type DetallePersistido,
} from '../models/pedidos.model.js';
import type { UsuarioAutenticado } from '../types/autenticacion.js';
import { PEDIDOS_POR_PAGINA } from '../types/pedido.js';
import type {
  AlcancePedido, DetallePedido, EstadoGestion, EstadoPedido, ItemNuevoPedido, NuevoPedido, Pedido,
  PaginaPedidos, PedidoConsultado, ResumenPedido,
} from '../types/pedido.js';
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

function alcanceDe(usuario: UsuarioAutenticado): AlcancePedido {
  if (usuario.rol === 'consumidor') return { rol: 'consumidor', id: usuario.id };
  if (usuario.rol !== 'cooperativa') {
    throw new ErrorPedido(403, 'NO_AUTORIZADO', 'La cuenta no tiene acceso a pedidos propios');
  }
  if (usuario.cooperativa_id === null) {
    throw new ErrorPedido(403, 'NO_AUTORIZADO', 'Se requiere una cooperativa activa');
  }
  return { rol: 'cooperativa', id: usuario.cooperativa_id };
}

export function estadoVisible(estado: CabeceraPersistida['estado']): EstadoPedido {
  return estado === 'confirmado' || estado === 'en_preparacion' ? 'recibido' : estado;
}

function resumirPedido(cabecera: CabeceraPersistida): ResumenPedido {
  return {
    ...cabecera,
    estado: estadoVisible(cabecera.estado),
    total: aNumero(cabecera.total),
    fecha_creacion: cabecera.fecha_creacion.toISOString(),
    fecha_actualizacion: cabecera.fecha_actualizacion.toISOString(),
    fecha_entrega: cabecera.fecha_entrega?.toISOString() ?? null,
  };
}

function detallarPedido(cabecera: CabeceraPersistida, detalles: DetallePersistido[]): PedidoConsultado {
  return { ...resumirPedido(cabecera), items: detalles.map((detalle) => ({
    ...detalle, precio_unitario: aNumero(detalle.precio_unitario),
  })) };
}

function pedidoNoEncontrado(): ErrorPedido {
  return new ErrorPedido(404, 'NO_ENCONTRADO', 'Pedido no encontrado');
}

function transicionInvalida(): ErrorPedido {
  return new ErrorPedido(409, 'TRANSICION_INVALIDA', 'El estado actual no permite este cambio');
}

export async function obtenerPedidos(usuario: UsuarioAutenticado): Promise<ResumenPedido[]> {
  return (await listarCabecerasPedido(alcanceDe(usuario))).map(resumirPedido);
}

export async function obtenerHistorialConsumidor(consumidorId: number, cursor: number | null): Promise<PaginaPedidos> {
  // La fila adicional identifica el primer pedido que debe incluir la página siguiente.
  const filas = await listarHistorialConsumidor(consumidorId, cursor, PEDIDOS_POR_PAGINA + 1);
  if (cursor !== null && filas[0]?.id !== cursor) throw pedidoNoEncontrado();
  return {
    pedidos: filas.slice(0, PEDIDOS_POR_PAGINA).map(({ cooperativa_nombre, ...cabecera }) => ({
      ...resumirPedido(cabecera), cooperativa_nombre,
    })),
    siguiente_cursor: filas[PEDIDOS_POR_PAGINA]?.id ?? null,
  };
}

export async function obtenerPedido(id: number, usuario: UsuarioAutenticado): Promise<PedidoConsultado> {
  const alcance = alcanceDe(usuario);
  return enTransaccion(async (cliente) => {
    const pedido = await buscarCabeceraPedido(cliente, id, alcance);
    if (!pedido) throw pedidoNoEncontrado();
    return detallarPedido(pedido, await listarDetallesPedido(cliente, id));
  });
}

export async function confirmarPedido(id: number, consumidorId: number): Promise<PedidoConsultado> {
  return enTransaccion(async (cliente) => {
    const pedido = await buscarCabeceraPedido(cliente, id, { rol: 'consumidor', id: consumidorId }, true);
    if (!pedido) throw pedidoNoEncontrado();
    if (pedido.estado !== 'pendiente') throw transicionInvalida();

    const cooperativa = await buscarCooperativaPedido(cliente, pedido.cooperativa_id);
    if (!cooperativa?.activa) throw new ErrorPedido(409, 'ENTIDAD_INACTIVA', 'La cooperativa está inactiva');
    const detalles = await listarDetallesPedido(cliente, id);
    if (detalles.length === 0) throw new ErrorPedido(409, 'PEDIDO_VACIO', 'El pedido no tiene productos');
    // PostgreSQL bloquea todos los productos por ID antes de validar y descontar.
    const productos = await buscarProductosPedido(cliente, detalles.map((item) => item.producto_id), true);
    if (productos.length !== detalles.length) throw new ErrorPedido(404, 'NO_ENCONTRADO', 'Producto no encontrado');
    prepararLineasPedido(detalles, productos, pedido.cooperativa_id);
    for (const item of detalles) {
      if (!(await descontarStock(cliente, pedido.cooperativa_id, item.producto_id, item.cantidad))) {
        throw new ErrorPedido(409, 'STOCK_INSUFICIENTE', 'Sin stock suficiente');
      }
    }
    return detallarPedido(await guardarEstadoPedido(cliente, id, 'recibido'), detalles);
  }, 'read committed');
}

export async function gestionarEstadoPedido(id: number, cooperativaId: number, estado: EstadoGestion): Promise<PedidoConsultado> {
  return enTransaccion(async (cliente) => {
    const pedido = await buscarCabeceraPedido(cliente, id, { rol: 'cooperativa', id: cooperativaId }, true);
    if (!pedido) throw pedidoNoEncontrado();
    const origen = estadoVisible(pedido.estado);
    if ((estado === 'preparado' && origen !== 'recibido') || (estado === 'entregado' && origen !== 'preparado')) {
      throw transicionInvalida();
    }
    const actualizado = await guardarEstadoPedido(cliente, id, estado);
    return detallarPedido(actualizado, await listarDetallesPedido(cliente, id));
  }, 'read committed');
}
