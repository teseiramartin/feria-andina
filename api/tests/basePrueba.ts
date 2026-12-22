import { Pool, type PoolClient } from 'pg';

export function configurarBasePrueba(entorno: NodeJS.ProcessEnv) {
  if (entorno.NODE_ENV !== 'test' || entorno.PRUEBAS_POSTGRES !== 'CONFIRMO_BASE_M4_TEST'
    || entorno.TEST_PGDATABASE !== 'feria_andina_m4_test'
    || entorno.TEST_PGHOST !== '127.0.0.1'
    || entorno.TEST_PGUSER !== 'feria_andina_m4_pruebas'
    || !entorno.TEST_PGPASSWORD
    || !entorno.TEST_PGPORT || !/^\d+$/.test(entorno.TEST_PGPORT)) {
    throw new Error('Integración bloqueada: configurá explícitamente el entorno PostgreSQL exclusivo de M4 test');
  }
  const port = Number(entorno.TEST_PGPORT);
  if (port < 1 || port > 65535) throw new Error('Puerto de prueba inválido');
  return {
    host: entorno.TEST_PGHOST, port, database: entorno.TEST_PGDATABASE,
    user: entorno.TEST_PGUSER, password: entorno.TEST_PGPASSWORD,
    options: '-c search_path=public', connectionTimeoutMillis: 3000,
  };
}

export function validarIdentidadPrueba(base: unknown, usuario: unknown): void {
  if (base !== 'feria_andina_m4_test' || usuario !== 'feria_andina_m4_pruebas') {
    throw new Error('Integración bloqueada: destino PostgreSQL incorrecto');
  }
}

export async function verificarDestinoPrueba(cliente: PoolClient): Promise<void> {
  // Primero identidad; no se ejecuta ninguna escritura si no coincide.
  const identidad = await cliente.query<{ base: string; usuario: string }>(
    'SELECT current_database() AS base, current_user AS usuario',
  );
  validarIdentidadPrueba(identidad.rows[0]?.base, identidad.rows[0]?.usuario);
  const marcador = await cliente.query<{ valido: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM public.entorno_prueba WHERE id = 1 AND marcador = $1)
      AND EXISTS (SELECT 1 FROM public.migraciones WHERE version = $2) AS valido`,
    ['feria_andina_m4_test_exclusiva', '004'],
  );
  if (marcador.rows[0]?.valido !== true) throw new Error('Integración bloqueada: falta marcador o migración');
}

export function abrirBasePrueba(): Pool {
  const config = configurarBasePrueba(process.env);
  // La aplicación se importa DESPUÉS de fijar estas variables, nunca antes.
  process.env.PGHOST = config.host;
  process.env.PGPORT = String(config.port);
  process.env.PGDATABASE = config.database;
  process.env.PGUSER = config.user;
  process.env.PGPASSWORD = config.password;
  process.env.PGOPTIONS = config.options;
  return new Pool(config);
}

export async function cargarDatosPrueba(pool: Pool): Promise<void> {
  const cliente = await pool.connect();
  try {
    await verificarDestinoPrueba(cliente);
    await cliente.query('BEGIN');
    await cliente.query('DELETE FROM public.detalle_pedido');
    await cliente.query('DELETE FROM public.pedidos');
    await cliente.query('DELETE FROM public.productos');
    await cliente.query('DELETE FROM public.usuarios');
    await cliente.query('DELETE FROM public.cooperativas');
    await cliente.query(`INSERT INTO public.usuarios (id, rol, nombre) VALUES
      (1, 'consumidor', 'Ana López'), (2, 'cooperativa', 'Sol de la Puna')`);
    await cliente.query("INSERT INTO public.cooperativas (id, nombre) VALUES (1, 'Cooperativa test'), (2, 'Otra test')");
    await cliente.query(`INSERT INTO public.productos (id, cooperativa_id, nombre, precio, stock) VALUES
      (7, 1, 'Producto test', 0.10, 5), (8, 1, 'Segundo test', 0.20, 5),
      (9, 2, 'Otra cooperativa', 100.00, 5), (10, 1, 'Sin stock', 10.00, 0)`);
    // Los IDs explícitos de los productos de prueba no avanzan la secuencia de las altas.
    await cliente.query("SELECT setval('public.productos_id_seq', MAX(id)) FROM public.productos");
    await cliente.query('COMMIT');
  } catch (error: unknown) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}
