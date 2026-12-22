import type { PoolClient } from 'pg';
import { consultar } from '../config/basedatos.js';
import type { AlcancePedido, EstadoPedido, ItemNuevoPedido, NuevoPedido } from '../types/pedido.js';

interface CabeceraPedido {
  id: number;
  consumidor_id: number;
  cooperativa_id: number;
  estado: 'pendiente';
  total: string;
  fecha_creacion: Date;
  fecha_actualizacion: Date;
}

interface DetalleCreado extends ItemNuevoPedido {
  id: number;
  pedido_id: number;
  precio_unitario: string;
}

export interface DetallePersistido extends DetalleCreado {
  producto_nombre: string;
}

export interface CabeceraPersistida extends Omit<CabeceraPedido, 'estado'> {
  estado: EstadoPedido | 'confirmado' | 'en_preparacion';
  fecha_entrega: Date | null;
}

const columnasCabecera = 'id, consumidor_id, cooperativa_id, estado, total, fecha_creacion, fecha_actualizacion, fecha_entrega';
// El comprador ve sus borradores. La cooperativa recibe únicamente pedidos ya confirmados.
const filtroPorAlcance = `(($1::integer IS NOT NULL AND consumidor_id = $1)
  OR ($2::integer IS NOT NULL AND cooperativa_id = $2
      AND estado IN ('confirmado', 'en_preparacion', 'recibido', 'preparado', 'entregado')))`;

function valoresAlcance(alcance: AlcancePedido): [number | null, number | null] {
  return alcance.rol === 'consumidor' ? [alcance.id, null] : [null, alcance.id];
}

export function listarCabecerasPedido(alcance: AlcancePedido): Promise<CabeceraPersistida[]> {
  const prioridadEstado = alcance.rol === 'cooperativa' ? `CASE
    WHEN estado IN ('recibido', 'confirmado', 'en_preparacion') THEN 1
    WHEN estado = 'preparado' THEN 2
    WHEN estado = 'entregado' THEN 3
  END,` : '';
  return consultar<CabeceraPersistida>(
    `SELECT ${columnasCabecera} FROM pedidos WHERE ${filtroPorAlcance}
     ORDER BY ${prioridadEstado} fecha_creacion DESC, id DESC`,
    valoresAlcance(alcance),
  );
}

export function listarHistorial(alcance: AlcancePedido, cursor: number | null, limite: number) {
  // Resolver la fecha en PostgreSQL conserva microsegundos. El cursor debe ser visible para la misma cuenta.
  const desde = cursor === null ? '' : `AND (fecha_creacion, id) <= (
    SELECT fecha_creacion, id FROM pedidos WHERE ${filtroPorAlcance} AND id = $4
  )`;
  const parametros = [...valoresAlcance(alcance), limite];
  if (cursor !== null) parametros.push(cursor);
  return consultar<CabeceraPersistida & { cooperativa_nombre: string }>(
    `SELECT p.*, c.nombre AS cooperativa_nombre
     FROM (SELECT ${columnasCabecera} FROM pedidos WHERE ${filtroPorAlcance} ${desde}
           ORDER BY fecha_creacion DESC, id DESC LIMIT $3) p
     JOIN cooperativas c ON c.id = p.cooperativa_id
     ORDER BY p.fecha_creacion DESC, p.id DESC`,
    parametros,
  );
}

export async function buscarCabeceraPedido(
  cliente: PoolClient, id: number, alcance: AlcancePedido, bloquear = false,
): Promise<CabeceraPersistida | undefined> {
  const seleccion = `SELECT ${columnasCabecera} FROM pedidos WHERE ${filtroPorAlcance} AND id = $3`;
  const resultado = await cliente.query<CabeceraPersistida>(
    bloquear ? seleccion + ' FOR UPDATE' : seleccion, [...valoresAlcance(alcance), id],
  );
  return resultado.rows[0];
}

export async function listarDetallesPedido(cliente: PoolClient, id: number): Promise<DetallePersistido[]> {
  const resultado = await cliente.query<DetallePersistido>(
    `SELECT d.id, d.pedido_id, d.producto_id, d.cantidad, d.precio_unitario, p.nombre AS producto_nombre
     FROM detalle_pedido d JOIN productos p ON p.id = d.producto_id
     WHERE d.pedido_id = $1 ORDER BY d.id`, [id],
  );
  return resultado.rows;
}

export async function guardarEstadoPedido(
  cliente: PoolClient, id: number, estado: 'recibido' | 'preparado' | 'entregado',
): Promise<CabeceraPersistida> {
  const resultado = await cliente.query<CabeceraPersistida>(
    `UPDATE pedidos SET estado = $2, fecha_actualizacion = statement_timestamp(),
       fecha_entrega = CASE WHEN $2 = 'entregado' THEN statement_timestamp() ELSE fecha_entrega END
     WHERE id = $1 RETURNING ${columnasCabecera}`, [id, estado],
  );
  const cabecera = resultado.rows[0];
  if (!cabecera) throw new Error('No se pudo guardar el estado del pedido');
  return cabecera;
}

export async function insertarPedido(cliente: PoolClient, entrada: NuevoPedido, consumidorId: number, total: string) {
  const resultado = await cliente.query<CabeceraPedido>(
    `INSERT INTO pedidos (consumidor_id, cooperativa_id, estado, total)
     VALUES ($1, $2, 'pendiente', $3)
     RETURNING id, consumidor_id, cooperativa_id, estado, total, fecha_creacion, fecha_actualizacion`,
    [consumidorId, entrada.cooperativa_id, total],
  );
  const pedido = resultado.rows[0];
  if (!pedido) throw new Error('No se pudo persistir el pedido');
  return pedido;
}

export async function insertarDetalle(cliente: PoolClient, pedidoId: number, item: ItemNuevoPedido, precio: string) {
  const resultado = await cliente.query<DetalleCreado>(
    `INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario)
     VALUES ($1, $2, $3, $4)
     RETURNING id, pedido_id, producto_id, cantidad, precio_unitario`,
    [pedidoId, item.producto_id, item.cantidad, precio],
  );
  const detalle = resultado.rows[0];
  if (!detalle) throw new Error('No se pudo persistir el detalle');
  return detalle;
}
