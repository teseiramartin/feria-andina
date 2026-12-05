import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { obtenerPuerto } from './entorno.js';

// pg obtiene PGDATABASE, PGUSER y PGPASSWORD del proceso. No se registran.
const pool = new Pool({
  host: process.env.PGHOST ?? '127.0.0.1',
  port: obtenerPuerto('PGPORT', 5432),
  connectionTimeoutMillis: 3000,
});

// Los errores de clientes inactivos ocurren fuera de las peticiones HTTP.
pool.on('error', () => {
  console.error('Error interno en una conexión inactiva de PostgreSQL');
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

/** Cada operación de la transacción recibe el mismo cliente. No usa pool.query. */
export async function enTransaccion<T>(
  operacion: (cliente: PoolClient) => Promise<T>,
  aislamiento: 'repeatable read' | 'read committed' = 'repeatable read',
): Promise<T> {
  const cliente = await pool.connect();
  let descartar = false;
  try {
    await cliente.query(aislamiento === 'read committed'
      ? 'BEGIN ISOLATION LEVEL READ COMMITTED'
      : 'BEGIN ISOLATION LEVEL REPEATABLE READ');
    const resultado = await operacion(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error: unknown) {
    try {
      await cliente.query('ROLLBACK');
    } catch {
      descartar = true;
    }
    throw error;
  } finally {
    cliente.release(descartar);
  }
}
