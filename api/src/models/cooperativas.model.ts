import { consultar } from '../config/basedatos.js';
import type { PoolClient } from 'pg';
import type { Cooperativa } from '../types/cooperativa.js';

export async function buscarCooperativaPedido(cliente: PoolClient, id: number) {
  const resultado = await cliente.query<{ id: number; activa: boolean }>(
    'SELECT id, activa FROM cooperativas WHERE id = $1', [id],
  );
  return resultado.rows[0];
}

export async function existeCooperativaActiva(cooperativaId: number): Promise<boolean> {
  const filas = await consultar<{ existe: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM cooperativas WHERE id = $1 AND activa) AS existe',
    [cooperativaId],
  );
  return filas[0]?.existe === true;
}

export function listarCooperativasActivas(): Promise<Cooperativa[]> {
  return consultar<Cooperativa>(
    'SELECT id, nombre FROM cooperativas WHERE activa = $1 ORDER BY nombre ASC, id ASC',
    [true],
  );
}
