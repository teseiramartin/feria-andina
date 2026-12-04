import { consultar } from '../config/basedatos.js';
import type { PoolClient } from 'pg';

export async function buscarCooperativaPedido(cliente: PoolClient, id: number) {
  const resultado = await cliente.query<{ id: number; activa: boolean }>(
    'SELECT id, activa FROM cooperativas WHERE id = $1', [id],
  );
  return resultado.rows[0];
}

export async function existeCooperativa(cooperativaId: number): Promise<boolean> {
  const filas = await consultar<{ existe: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM cooperativas WHERE id = $1) AS existe',
    [cooperativaId],
  );
  return filas[0]?.existe === true;
}
