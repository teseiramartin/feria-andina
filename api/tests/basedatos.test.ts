import type { Pool, PoolConfig } from 'pg';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

const captura = vi.hoisted((): { pool: Pool | undefined } => ({ pool: undefined }));

// Se captura el Pool real: no se simula su EventEmitter ni se abren conexiones.
vi.mock('pg', async (importOriginal) => {
  const original = await importOriginal<typeof import('pg')>();
  return {
    ...original,
    Pool: class extends original.Pool {
      constructor(config?: PoolConfig) {
        super(config);
        captura.pool = this;
      }
    },
  };
});

import { cerrarBaseDatos } from '../src/config/basedatos.js';

afterEach(() => vi.restoreAllMocks());
afterAll(async () => cerrarBaseDatos());

describe('SEC-01: errores del pool fuera de una petición HTTP', () => {
  it('maneja el evento error sin propagarlo ni registrar detalles del driver', () => {
    const pool = captura.pool;
    if (!pool) throw new Error('No se capturó el pool de la configuración');
    const registro = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const errorSintetico = new Error('Detalle sintético del driver que no debe registrarse');

    expect(pool.totalCount).toBe(0);
    expect(() => pool.emit('error', errorSintetico)).not.toThrow();
    expect(registro.mock.calls).toEqual([
      ['Error interno en una conexión inactiva de PostgreSQL'],
    ]);
    expect(pool.totalCount).toBe(0);
  });
});
