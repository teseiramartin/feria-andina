import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const archivo = new URL('../.env.test', import.meta.url);
if (existsSync(archivo)) {
  const local = parseEnv(readFileSync(archivo, 'utf8'));
  for (const clave of ['TEST_PGHOST', 'TEST_PGPORT', 'TEST_PGDATABASE', 'TEST_PGUSER', 'TEST_PGPASSWORD', 'PRUEBAS_POSTGRES']) {
    const valor = local[clave];
    if (process.env[clave] === undefined && valor !== undefined) process.env[clave] = valor;
  }
}
