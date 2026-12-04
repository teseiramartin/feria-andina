import { Pool, type QueryResultRow } from 'pg';
import { obtenerPuerto } from './entorno.js';

// pg obtiene PGDATABASE, PGUSER y PGPASSWORD del proceso. No se registran.
const pool = new Pool({
  host: process.env.PGHOST ?? '127.0.0.1',
  port: obtenerPuerto('PGPORT', 5432),
  connectionTimeoutMillis: 3000,
});

export async function consultar<Fila extends QueryResultRow>(
  texto: string,
  valores: unknown[],
): Promise<Fila[]> {
  const resultado = await pool.query<Fila>(texto, valores);
  return resultado.rows;
}

export async function cerrarBaseDatos(): Promise<void> {
  await pool.end();
}
