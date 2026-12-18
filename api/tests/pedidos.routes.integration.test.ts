import { randomBytes } from 'node:crypto';
import type { Express } from 'express';
import type { Pool } from 'pg';
import request from 'supertest';
import { SignJWT } from 'jose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { abrirBasePrueba, cargarDatosPrueba, verificarDestinoPrueba } from './basePrueba.js';

let pool: Pool | undefined;
let app: Express;
let cerrarAplicacion: (() => Promise<void>) | undefined;
let jwtConsumidor: string;
let jwtCooperativa: string;
const entrada = { cooperativa_id: 1, items: [{ producto_id: 7, cantidad: 1 }] };

beforeAll(async () => {
  // Si falla esta protección no se importa app ni se abre su pool.
  pool = abrirBasePrueba();
  const cliente = await pool.connect();
  try { await verificarDestinoPrueba(cliente); } finally { cliente.release(); }
  const clave = randomBytes(32);
  process.env.JWT_CLAVE_BASE64 = clave.toString('base64');
  process.env.JWT_EMISOR = 'feria-andina-integracion';
  process.env.JWT_AUDIENCIA = 'pedidos-integracion';
  async function firmar(id: string) {
    return new SignJWT().setProtectedHeader({ alg: 'HS256' }).setSubject(id).setIssuedAt()
      .setIssuer('feria-andina-integracion').setAudience('pedidos-integracion')
      .setExpirationTime('1h').sign(clave);
  }
  jwtConsumidor = await firmar('1');
  jwtCooperativa = await firmar('2');
  ({ app } = await import('../src/app.js'));
  cerrarAplicacion = (await import('../src/config/basedatos.js')).cerrarBaseDatos;
});
beforeEach(async () => {
  if (!pool) throw new Error('No se preparó PostgreSQL de prueba');
  await cargarDatosPrueba(pool);
});
afterAll(async () => {
  try { await cerrarAplicacion?.(); } finally { await pool?.end(); }
});

function crear(cuerpo: object = entrada) {
  return request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + jwtConsumidor).send(cuerpo);
}
async function estadoPersistido() {
  if (!pool) throw new Error('No se preparó PostgreSQL de prueba');
  const resultado = await pool.query<{ pedidos: number; detalles: number; stock: number }>(`SELECT
    (SELECT count(*)::integer FROM pedidos) AS pedidos,
    (SELECT count(*)::integer FROM detalle_pedido) AS detalles,
    (SELECT stock FROM productos WHERE id = 7) AS stock`);
  return resultado.rows[0];
}

describe('Historial del comprador con PostgreSQL real', () => {
  function consultar(ruta: string) {
    return request(app).get(ruta).set('Cookie', 'feria_sesion=' + jwtConsumidor);
  }

  it('pagina por fecha e id sin duplicar ni omitir pedidos aunque se agregue uno al inicio', async () => {
    if (!pool) throw new Error('No se preparó PostgreSQL de prueba');
    await pool.query(`INSERT INTO pedidos (id, consumidor_id, cooperativa_id, total, fecha_creacion)
      SELECT n, 1, 1, 0.10, TIMESTAMPTZ '2026-12-01 12:00:00+00'
        + CASE WHEN n <= 9 THEN 3 WHEN n = 10 THEN 2 ELSE 1 END * INTERVAL '1 microsecond'
      FROM generate_series(1, 12) AS n`);
    await pool.query('UPDATE cooperativas SET activa = false WHERE id = 1');
    const primera = await consultar('/pedidos?limite=10').expect(200);
    expect(primera.body.pedidos.map((pedido: { id: number }) => pedido.id)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1, 10]);
    expect(primera.body.pedidos[0]).toMatchObject({ cooperativa_nombre: 'Cooperativa test', total: 0.1 });
    expect(primera.body.siguiente_cursor).toBe(12);

    await pool.query(`INSERT INTO pedidos (id, consumidor_id, cooperativa_id, total, fecha_creacion)
      VALUES (13, 1, 2, 100, '2026-12-02 12:00:00+00')`);
    const siguiente = await consultar('/pedidos?limite=10&cursor=12').expect(200);
    expect(siguiente.body.pedidos.map((pedido: { id: number }) => pedido.id)).toEqual([12, 11]);
    expect(siguiente.body.siguiente_cursor).toBeNull();
    expect((await consultar('/pedidos').expect(200)).body).toHaveLength(13);
  });

  it('aísla el listado y devuelve el mismo 404 para un cursor ajeno o inexistente', async () => {
    if (!pool) throw new Error('No se preparó PostgreSQL de prueba');
    await pool.query("UPDATE usuarios SET rol = 'consumidor' WHERE id = 2");
    await pool.query('INSERT INTO pedidos (id, consumidor_id, cooperativa_id, total) VALUES (45, 2, 1, 0.10)');
    expect((await consultar('/pedidos?limite=10').expect(200)).body).toEqual({ pedidos: [], siguiente_cursor: null });
    const ajeno = await consultar('/pedidos?limite=10&cursor=45').expect(404);
    const inexistente = await consultar('/pedidos?limite=10&cursor=46').expect(404);
    expect(ajeno.body).toEqual(inexistente.body);
    await consultar('/pedidos/45').expect(404);
  });

  it('muestra nombre y precio histórico en confirmación y detalle incluso tras la baja del producto', async () => {
    if (!pool) throw new Error('No se preparó PostgreSQL de prueba');
    const pedido = await crear().expect(201);
    await pool.query('UPDATE productos SET precio = 99 WHERE id = 7');
    const confirmado = await request(app).post(`/pedidos/${pedido.body.id}/confirmacion`)
      .set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + jwtConsumidor).expect(200);
    expect(confirmado.body.items[0]).toMatchObject({ producto_nombre: 'Producto test', cantidad: 1, precio_unitario: 0.1 });
    await pool.query('UPDATE productos SET activo = false WHERE id = 7');
    const detalle = await consultar(`/pedidos/${pedido.body.id}`).expect(200);
    expect(detalle.body.items).toEqual(confirmado.body.items);
    expect(detalle.body.total).toBe(0.1);
  });
});

describe('POST /pedidos con PostgreSQL real, sin mocks', () => {
  it('el catálogo sigue siendo público y conserva los productos con stock cero', async () => {
    const respuesta = await request(app).get('/productos?cooperativaId=1');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toContainEqual({ id: 10, nombre: 'Sin stock', precio: 10, stock: 0 });
  });
  it('201: persiste precios históricos, total exacto y mantiene stock', async () => {
    const respuesta = await crear({ cooperativa_id: 1, items: [
      { producto_id: 7, cantidad: 1 }, { producto_id: 8, cantidad: 1 },
    ] });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({ consumidor_id: 1, cooperativa_id: 1, estado: 'pendiente', total: 0.3 });
    expect(respuesta.body.items).toHaveLength(2);
    expect(respuesta.body.items[0]).toMatchObject({ producto_id: 7, cantidad: 1, precio_unitario: 0.1 });
    expect(await estadoPersistido()).toEqual({ pedidos: 1, detalles: 2, stock: 5 });
    const datos = await pool?.query('SELECT total FROM pedidos WHERE id = $1', [respuesta.body.id]);
    expect(datos?.rows[0].total).toBe('0.30');
    await pool?.query('UPDATE productos SET precio = 9.99 WHERE id = 7');
    const detalle = await pool?.query('SELECT precio_unitario FROM detalle_pedido WHERE producto_id = 7');
    expect(detalle?.rows[0].precio_unitario).toBe('0.10');
  });
  it('201: cantidad exactamente igual al stock; dos pendientes no lo reservan', async () => {
    const cuerpo = { cooperativa_id: 1, items: [{ producto_id: 7, cantidad: 5 }] };
    expect((await crear(cuerpo)).status).toBe(201);
    expect((await crear(cuerpo)).status).toBe(201);
    expect(await estadoPersistido()).toEqual({ pedidos: 2, detalles: 2, stock: 5 });
  });
  it.each([
    { cooperativa_id: 1, items: [] },
    { cooperativa_id: 1, items: [{ producto_id: 7, cantidad: 0 }] },
    { cooperativa_id: 1, items: [{ producto_id: 7, cantidad: -1 }] },
    { cooperativa_id: 1, items: [{ producto_id: 7, cantidad: 1.5 }] },
    { cooperativa_id: 1, items: [entrada.items[0], entrada.items[0]] },
    { ...entrada, consumidor_id: 2 }, { ...entrada, total: 0 },
  ])('400: rechaza entrada inválida %# sin escrituras', async (cuerpo) => {
    expect((await crear(cuerpo)).status).toBe(400);
    expect(await estadoPersistido()).toEqual({ pedidos: 0, detalles: 0, stock: 5 });
  });
  it.each([[7, 6], [10, 1], [9, 1]])('409: producto %s, cantidad %s sin escrituras', async (id, cantidad) => {
    const respuesta = await crear({ cooperativa_id: 1, items: [{ producto_id: id, cantidad }] });
    expect(respuesta.status).toBe(409);
    expect(await estadoPersistido()).toEqual({ pedidos: 0, detalles: 0, stock: 5 });
  });
  it.each(['cooperativa', 'producto'])('409: entidad inactiva %s', async (entidad) => {
    if (entidad === 'cooperativa') await pool?.query('UPDATE cooperativas SET activa = false WHERE id = 1');
    else await pool?.query('UPDATE productos SET activo = false WHERE id = 7');
    expect((await crear()).status).toBe(409);
    expect(await estadoPersistido()).toEqual({ pedidos: 0, detalles: 0, stock: 5 });
  });
  it('409: límite monetario sin escrituras', async () => {
    await pool?.query('UPDATE productos SET precio = 9999999999.99, stock = 101 WHERE id = 7');
    expect((await crear({ cooperativa_id: 1, items: [{ producto_id: 7, cantidad: 101 }] })).status).toBe(409);
    expect(await estadoPersistido()).toEqual({ pedidos: 0, detalles: 0, stock: 101 });
  });
  it('201: total exactamente en el límite monetario', async () => {
    await pool?.query('UPDATE productos SET precio = 9999999999.99, stock = 100 WHERE id = 7');
    await pool?.query('UPDATE productos SET precio = 0.99 WHERE id = 8');
    const respuesta = await crear({ cooperativa_id: 1, items: [
      { producto_id: 7, cantidad: 100 }, { producto_id: 8, cantidad: 1 },
    ] });
    expect(respuesta.status).toBe(201);
    expect(respuesta.body.total).toBe(999999999999.99);
    const resultado = await pool?.query<{ total: string }>('SELECT total FROM pedidos');
    expect(resultado?.rows[0]?.total).toBe('999999999999.99');
  });
  it.each([
    { cooperativa_id: 999, items: entrada.items },
    { cooperativa_id: 1, items: [{ producto_id: 999, cantidad: 1 }] },
  ])('404: recurso inexistente %# sin escrituras', async (cuerpo) => {
    expect((await crear(cuerpo)).status).toBe(404);
    expect(await estadoPersistido()).toEqual({ pedidos: 0, detalles: 0, stock: 5 });
  });
  it('401 y 403 preceden al análisis del JSON', async () => {
    expect((await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Content-Type', 'application/json').send('{')).status).toBe(401);
    expect((await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + jwtCooperativa)
      .set('Content-Type', 'application/json').send('{')).status).toBe(403);
    expect(await estadoPersistido()).toEqual({ pedidos: 0, detalles: 0, stock: 5 });
  });
  it('401: consumidor deshabilitado', async () => {
    await pool?.query('UPDATE usuarios SET habilitado = false WHERE id = 1');
    expect((await crear()).status).toBe(401);
  });
  it('500 y rollback real de cabecera y primer detalle si falla el segundo', async () => {
    if (!pool) throw new Error('No se preparó PostgreSQL de prueba');
    const cliente = await pool.connect();
    try {
      await verificarDestinoPrueba(cliente);
      await cliente.query(`CREATE FUNCTION public.fallar_detalle_m4_prueba() RETURNS trigger
        LANGUAGE plpgsql AS $$ BEGIN
          IF NEW.producto_id = 8 THEN RAISE EXCEPTION 'fallo sintético de persistencia'; END IF;
          RETURN NEW;
        END $$`);
      await cliente.query(`CREATE TRIGGER fallo_detalle_m4_prueba BEFORE INSERT ON public.detalle_pedido
        FOR EACH ROW EXECUTE FUNCTION public.fallar_detalle_m4_prueba()`);
      const respuesta = await crear({ cooperativa_id: 1, items: [
        { producto_id: 7, cantidad: 1 }, { producto_id: 8, cantidad: 1 },
      ] });
      expect(respuesta.status).toBe(500);
      expect(respuesta.body).toEqual({ error: { codigo: 'ERROR_INTERNO', mensaje: 'Error interno del servidor' } });
      expect(await estadoPersistido()).toEqual({ pedidos: 0, detalles: 0, stock: 5 });
    } finally {
      try {
        await cliente.query('DROP TRIGGER IF EXISTS fallo_detalle_m4_prueba ON public.detalle_pedido');
        await cliente.query('DROP FUNCTION IF EXISTS public.fallar_detalle_m4_prueba()');
      } finally { cliente.release(); }
    }
  });
});
