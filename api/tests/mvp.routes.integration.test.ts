import { randomBytes } from 'node:crypto';
import { hash } from 'bcryptjs';
import type { Express } from 'express';
import type { Pool } from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { abrirBasePrueba, cargarDatosPrueba, verificarDestinoPrueba } from './basePrueba.js';

let pool: Pool;
let app: Express;
let cerrarAplicacion: (() => Promise<void>) | undefined;
let contrasenaHash: string;
const contrasena = randomBytes(18).toString('hex');
const cuentas = {
  comprador: { correo: 'comprador@example.test', id: 1, nombre: 'Ana López', rol: 'consumidor', cooperativa_id: null },
  cooperativa: { correo: 'feria@example.test', id: 2, nombre: 'Sol de la Puna', rol: 'cooperativa', cooperativa_id: 1 },
  otraCooperativa: { correo: 'otra@example.test', id: 3, nombre: 'Las Yungas', rol: 'cooperativa', cooperativa_id: 2 },
  otroComprador: { correo: 'otro@example.test', id: 4, nombre: 'Pablo Gil', rol: 'consumidor', cooperativa_id: null },
};

beforeAll(async () => {
  pool = abrirBasePrueba();
  const cliente = await pool.connect();
  try { await verificarDestinoPrueba(cliente); } finally { cliente.release(); }
  process.env.JWT_CLAVE_BASE64 = randomBytes(32).toString('base64');
  process.env.JWT_EMISOR = 'feria-andina-integracion';
  process.env.JWT_AUDIENCIA = 'mvp-integracion';
  contrasenaHash = await hash(contrasena, 4);
  ({ app } = await import('../src/app.js'));
  cerrarAplicacion = (await import('../src/config/basedatos.js')).cerrarBaseDatos;
});

beforeEach(async () => {
  await cargarDatosPrueba(pool);
  await pool.query(
    'UPDATE usuarios SET correo = $1, contrasena_hash = $2 WHERE id = 1',
    [cuentas.comprador.correo, contrasenaHash],
  );
  await pool.query(
    `UPDATE usuarios SET correo = $1, contrasena_hash = $2, cooperativa_id = 1 WHERE id = 2`,
    [cuentas.cooperativa.correo, contrasenaHash],
  );
  await pool.query(
    `INSERT INTO usuarios (id, rol, correo, contrasena_hash, cooperativa_id, nombre) VALUES
       (3, 'cooperativa', $1, $3, 2, $4), (4, 'consumidor', $2, $3, NULL, $5)`,
    [cuentas.otraCooperativa.correo, cuentas.otroComprador.correo, contrasenaHash,
      cuentas.otraCooperativa.nombre, cuentas.otroComprador.nombre],
  );
});

afterAll(async () => {
  try { await cerrarAplicacion?.(); } finally { await pool?.end(); }
});

async function autenticarComo(tipo: keyof typeof cuentas): Promise<string> {
  const { correo, ...usuario } = cuentas[tipo];
  const respuesta = await request(app).post('/auth/login').set('X-Feria-CSRF', '1').send({ correo, contrasena });
  expect(respuesta.status).toBe(200);
  expect(respuesta.body.usuario).toEqual(usuario);
  const [cookie] = respuesta.get('Set-Cookie') ?? [];
  if (!cookie) throw new Error('Falta la cookie de sesión');
  return cookie.split(';')[0]!;
}

function autorizar(solicitud: request.Test, cookie: string): request.Test {
  return solicitud.set('Cookie', cookie).set('X-Feria-CSRF', '1');
}

async function crearBorrador(cookie: string, cantidad = 1): Promise<number> {
  const respuesta = await autorizar(request(app).post('/pedidos'), cookie)
    .send({ cooperativa_id: 1, items: [{ producto_id: 7, cantidad }] });
  expect(respuesta.status).toBe(201);
  expect(respuesta.body.estado).toBe('pendiente');
  return (respuesta.body as { id: number }).id;
}

function confirmar(id: number, cookie: string): request.Test {
  return autorizar(request(app).post(`/pedidos/${id}/confirmacion`), cookie);
}

function cambiarEstado(id: number, estado: string, cookie: string): request.Test {
  return autorizar(request(app).patch(`/pedidos/${id}/estado`), cookie).send({ estado });
}

async function stockActual(): Promise<number | undefined> {
  const resultado = await pool.query<{ stock: number }>('SELECT stock FROM productos WHERE id = 7');
  return resultado.rows[0]?.stock;
}

describe('RF1–RF5 con PostgreSQL real, sin mocks', () => {
  it('recupera la sesión con la cookie del navegador y deja de reconocerla al salir', async () => {
    const navegador = request.agent(app);
    const { correo, ...usuario } = cuentas.comprador;
    const ingreso = await navegador.post('/auth/login').set('X-Feria-CSRF', '1').send({ correo, contrasena }).expect(200);
    expect(ingreso.body).not.toHaveProperty('token');
    expect(ingreso.body.usuario).toEqual(usuario);
    const sesion = await navegador.get('/auth/me').expect(200);
    expect(sesion.body.usuario).toEqual(usuario);
    await navegador.post('/auth/logout').expect(403);
    await navegador.get('/auth/me').expect(200);
    await navegador.post('/auth/logout').set('X-Feria-CSRF', '1').expect(204);
    await navegador.get('/auth/me').expect(401);
  });

  it('lee el nombre vigente al recuperar una sesión y al cambiar de cuenta', async () => {
    const navegador = request.agent(app);
    const { correo, ...usuario } = cuentas.cooperativa;
    const nombre = 'Cooperativa de artesanas de la Quebrada de Humahuaca';
    await navegador.post('/auth/login').set('X-Feria-CSRF', '1').send({ correo, contrasena }).expect(200);
    await pool.query('UPDATE usuarios SET nombre = $1 WHERE id = $2', [nombre, usuario.id]);
    const sesion = await navegador.get('/auth/me').expect(200);
    expect(sesion.body.usuario).toEqual({ ...usuario, nombre });
    await navegador.post('/auth/logout').set('X-Feria-CSRF', '1').expect(204);
    await navegador.post('/auth/login').set('X-Feria-CSRF', '1').send({ correo: cuentas.comprador.correo, contrasena }).expect(200);
    const nueva = await navegador.get('/auth/me').expect(200);
    expect(nueva.body.usuario.nombre).toBe(cuentas.comprador.nombre);
  });

  it('rechaza nombres de cuenta compuestos solo por espacios', async () => {
    await expect(pool.query('UPDATE usuarios SET nombre = $1 WHERE id = $2', [' \t ', cuentas.comprador.id]))
      .rejects.toMatchObject({ code: '23514', constraint: 'usuarios_nombre_visible' });
  });

  it('autentica los dos roles y da el mismo error para contraseña incorrecta, cuenta desconocida y deshabilitada', async () => {
    await autenticarComo('comprador');
    await autenticarComo('cooperativa');
    const incorrecta = await request(app).post('/auth/login').set('X-Feria-CSRF', '1')
      .send({ correo: cuentas.comprador.correo, contrasena: randomBytes(18).toString('hex') });
    const desconocida = await request(app).post('/auth/login').set('X-Feria-CSRF', '1').send({ correo: 'nadie@example.test', contrasena });
    await pool.query('UPDATE usuarios SET habilitado = false WHERE id = 1');
    const deshabilitada = await request(app).post('/auth/login').set('X-Feria-CSRF', '1').send({ correo: cuentas.comprador.correo, contrasena });
    expect([incorrecta.status, desconocida.status, deshabilitada.status]).toEqual([401, 401, 401]);
    expect(incorrecta.body).toEqual(desconocida.body);
    expect(deshabilitada.body).toEqual(desconocida.body);
  });

  it('aísla el ABM, protege el stock observado y oculta bajas del catálogo público', async () => {
    const propia = await autenticarComo('cooperativa');
    const otra = await autenticarComo('otraCooperativa');
    const compradora = await autenticarComo('comprador');
    const datos = { nombre: 'Producto nuevo', precio: 12.35, stock: 2 };
    const alta = await autorizar(request(app).post('/cooperativa/productos'), propia).send(datos);
    expect(alta.status).toBe(201);
    expect(alta.body).toMatchObject({ ...datos, activo: true });
    const { id } = alta.body as { id: number };
    const ruta = `/cooperativa/productos/${id}`;
    const edicion = { ...datos, stock: 1, stockEsperado: 2 };

    expect((await autorizar(request(app).get('/cooperativa/productos'), compradora)).status).toBe(403);
    expect((await autorizar(request(app).put(ruta), otra).send(edicion)).status).toBe(404);
    expect((await autorizar(request(app).delete(ruta), otra)).status).toBe(404);
    expect((await autorizar(request(app).put(ruta), propia).send(edicion)).body).toMatchObject({ stock: 1 });
    const obsoleto = await autorizar(request(app).put(ruta), propia).send(edicion);
    expect(obsoleto.status).toBe(409);
    expect(obsoleto.body.error.codigo).toBe('STOCK_MODIFICADO');

    const publico = () => request(app).get('/productos?cooperativaId=1');
    expect((await publico()).body).toContainEqual({ id, nombre: datos.nombre, precio: datos.precio, stock: 1 });
    expect((await autorizar(request(app).delete(ruta), propia)).status).toBe(204);
    expect((await publico()).body).not.toContainEqual(expect.objectContaining({ id }));
    const listado = await autorizar(request(app).get('/cooperativa/productos'), propia);
    expect(listado.body).toContainEqual(expect.objectContaining({ id, activo: false }));

    await pool.query('UPDATE cooperativas SET activa = false WHERE id = 2');
    expect((await request(app).get('/cooperativas')).body).toEqual([{ id: 1, nombre: 'Cooperativa test' }]);
    expect((await request(app).get('/productos?cooperativaId=2')).status).toBe(404);
    expect((await autorizar(request(app).get('/cooperativa/productos'), otra)).status).toBe(403);
  });

  it('confirma el comprador y la cooperativa propia avanza en orden hasta Entregado', async () => {
    const comprador = await autenticarComo('comprador');
    const cooperativa = await autenticarComo('cooperativa');
    const otraCooperativa = await autenticarComo('otraCooperativa');
    const otroComprador = await autenticarComo('otroComprador');
    const id = await crearBorrador(comprador, 5);

    expect(await stockActual()).toBe(5);
    expect((await autorizar(request(app).get('/pedidos'), cooperativa)).body).toEqual([]);
    expect((await confirmar(id, otroComprador)).status).toBe(404);
    expect((await confirmar(id, cooperativa)).status).toBe(403);
    const recibido = await confirmar(id, comprador);
    expect(recibido.status).toBe(200);
    expect(recibido.body).toMatchObject({ estado: 'recibido', fecha_entrega: null, total: 0.5 });
    expect((await confirmar(id, comprador)).status).toBe(409);
    expect(await stockActual()).toBe(0);

    expect((await autorizar(request(app).get('/pedidos'), cooperativa)).body)
      .toEqual([expect.objectContaining({ id, estado: 'recibido' })]);
    expect((await autorizar(request(app).get('/pedidos'), otraCooperativa)).body).toEqual([]);
    expect((await autorizar(request(app).get(`/pedidos/${id}`), otraCooperativa)).status).toBe(404);
    expect((await cambiarEstado(id, 'entregado', cooperativa)).status).toBe(409);
    expect((await cambiarEstado(id, 'preparado', comprador)).status).toBe(403);
    expect((await cambiarEstado(id, 'preparado', otraCooperativa)).status).toBe(404);
    expect((await cambiarEstado(id, 'recibido', cooperativa)).status).toBe(400);
    expect((await cambiarEstado(id, 'preparado', cooperativa)).body.estado).toBe('preparado');
    const entregado = await cambiarEstado(id, 'entregado', cooperativa);
    expect(entregado.status).toBe(200);
    expect(entregado.body).toMatchObject({ estado: 'entregado', fecha_entrega: expect.any(String) });
    expect((await cambiarEstado(id, 'entregado', cooperativa)).status).toBe(409);
    expect((await autorizar(request(app).get(`/pedidos/${id}`), comprador)).body).toEqual(entregado.body);
  });

  it('ordena la bandeja propia por estado visible, creación e ID y mantiene el historial del comprador', async () => {
    const cooperativa = await autenticarComo('cooperativa');
    const comprador = await autenticarComo('comprador');
    await pool.query(`
      INSERT INTO pedidos (id, consumidor_id, cooperativa_id, estado, total, fecha_creacion) VALUES
        (11, 1, 1, 'confirmado',     1, '2026-12-02T10:00Z'),
        (12, 1, 1, 'recibido',       1, '2026-12-02T10:00Z'),
        (13, 1, 1, 'en_preparacion', 1, '2026-12-01T10:00Z'),
        (14, 1, 1, 'preparado',      1, '2026-12-03T10:00Z'),
        (15, 1, 1, 'entregado',      1, '2026-12-04T10:00Z'),
        (16, 1, 2, 'recibido',       1, '2026-12-05T10:00Z'),
        (17, 4, 1, 'preparado',      1, '2026-12-01T10:00Z'),
        (18, 1, 1, 'pendiente',      1, '2026-12-06T10:00Z')
    `);

    async function listarIds(cookie: string): Promise<number[]> {
      const respuesta = await autorizar(request(app).get('/pedidos'), cookie).expect(200);
      return (respuesta.body as { id: number }[]).map((pedido) => pedido.id);
    }

    expect(await listarIds(cooperativa)).toEqual([12, 11, 13, 14, 17, 15]);
    await cambiarEstado(12, 'preparado', cooperativa).expect(200);
    expect(await listarIds(cooperativa)).toEqual([11, 13, 14, 12, 17, 15]);
    await cambiarEstado(12, 'entregado', cooperativa).expect(200);
    expect(await listarIds(cooperativa)).toEqual([11, 13, 14, 17, 15, 12]);
    expect(await listarIds(comprador)).toEqual([18, 16, 15, 14, 12, 11, 13]);
  });

  it('pagina los pedidos visibles de la cooperativa por fecha e id, sin reordenar al prepararlos', async () => {
    const cooperativa = await autenticarComo('cooperativa');
    const consultar = (cursor?: number) => autorizar(request(app).get(
      '/pedidos?limite=10' + (cursor === undefined ? '' : '&cursor=' + cursor),
    ), cooperativa);
    await pool.query(`
      INSERT INTO pedidos (id, consumidor_id, cooperativa_id, estado, total, fecha_creacion)
      SELECT id, 1, 1, 'recibido', 10, '2026-12-01T10:00Z' FROM generate_series(1, 11) AS id
    `);
    await pool.query(`
      INSERT INTO pedidos (id, consumidor_id, cooperativa_id, estado, total, fecha_creacion) VALUES
        (12, 4, 1, 'entregado', 20, '2026-12-02T10:00Z'),
        (13, 1, 1, 'pendiente', 10, '2026-12-03T10:00Z'),
        (14, 1, 2, 'recibido',  10, '2026-12-03T10:00Z'),
        (15, 1, 1, 'cancelado', 10, '2026-12-03T10:00Z')
    `);
    const primera = await consultar().expect(200);
    expect(primera.body.pedidos.map(({ id }: { id: number }) => id)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    expect(primera.body.pedidos[0]).toMatchObject({ cooperativa_nombre: 'Cooperativa test', total: 20 });
    expect(primera.body.siguiente_cursor).toBe(2);
    await cambiarEstado(11, 'preparado', cooperativa).expect(200);
    expect((await consultar().expect(200)).body.pedidos[1]).toMatchObject({ id: 11, estado: 'preparado' });
    const ultima = await consultar(2).expect(200);
    expect(ultima.body.pedidos.map(({ id }: { id: number }) => id)).toEqual([2, 1]);
    expect(ultima.body.siguiente_cursor).toBeNull();
    for (const oculto of [13, 14, 15]) await consultar(oculto).expect(404);
  });

  it('solo permite una confirmación concurrente sobre la última unidad', async () => {
    await pool.query('UPDATE productos SET stock = 1 WHERE id = 7');
    const comprador = await autenticarComo('comprador');
    const otroComprador = await autenticarComo('otroComprador');
    const primero = await crearBorrador(comprador);
    const segundo = await crearBorrador(otroComprador);

    const resultados = await Promise.all([confirmar(primero, comprador), confirmar(segundo, otroComprador)]);
    expect(resultados.map((resultado) => resultado.status).sort()).toEqual([200, 409]);
    expect(resultados.find((resultado) => resultado.status === 409)?.body.error.codigo).toBe('STOCK_INSUFICIENTE');
    expect(await stockActual()).toBe(0);
    const persistidos = await pool.query<{ estado: string }>('SELECT estado FROM pedidos ORDER BY estado');
    expect(persistidos.rows).toEqual([{ estado: 'pendiente' }, { estado: 'recibido' }]);
  });

  it('solo descuenta stock una vez si el comprador confirma dos veces a la vez', async () => {
    const comprador = await autenticarComo('comprador');
    const id = await crearBorrador(comprador);
    const resultados = await Promise.all([confirmar(id, comprador), confirmar(id, comprador)]);
    expect(resultados.map((resultado) => resultado.status).sort()).toEqual([200, 409]);
    expect(resultados.find((resultado) => resultado.status === 409)?.body.error.codigo).toBe('TRANSICION_INVALIDA');
    expect(await stockActual()).toBe(4);
  });

  it.each(['confirmado', 'en_preparacion'])('permite preparar el estado histórico %s sin repetir el descuento', async (estado) => {
    const comprador = await autenticarComo('comprador');
    const cooperativa = await autenticarComo('cooperativa');
    const id = await crearBorrador(comprador);
    expect((await confirmar(id, comprador)).status).toBe(200);
    await pool.query('UPDATE pedidos SET estado = $2 WHERE id = $1', [id, estado]);
    expect((await autorizar(request(app).get(`/pedidos/${id}`), cooperativa)).body.estado).toBe('recibido');
    expect((await cambiarEstado(id, 'preparado', cooperativa)).body.estado).toBe('preparado');
    expect(await stockActual()).toBe(4);
  });

  it('revierte el descuento si PostgreSQL rechaza el cambio de estado', async () => {
    const comprador = await autenticarComo('comprador');
    const id = await crearBorrador(comprador);
    await pool.query(`CREATE FUNCTION fallo_confirmacion_m6() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN RAISE EXCEPTION 'Fallo intencional de confirmación de prueba'; END $$`);
    try {
      await pool.query(`CREATE TRIGGER fallo_confirmacion_m6 BEFORE UPDATE ON pedidos
        FOR EACH ROW EXECUTE FUNCTION fallo_confirmacion_m6()`);
      const rechazo = await confirmar(id, comprador);
      expect(rechazo.status).toBe(500);
      expect(rechazo.body.error.codigo).toBe('ERROR_INTERNO');
      expect(await stockActual()).toBe(5);
      expect((await autorizar(request(app).get(`/pedidos/${id}`), comprador)).body.estado).toBe('pendiente');
    } finally {
      await pool.query('DROP TRIGGER IF EXISTS fallo_confirmacion_m6 ON pedidos');
      await pool.query('DROP FUNCTION fallo_confirmacion_m6()');
    }
  });

  it('agrupa por producto y mes local con precio histórico, excluyendo otros estados y cooperativas', async () => {
    const propia = await autenticarComo('cooperativa');
    const otra = await autenticarComo('otraCooperativa');
    const guardar = async (cooperativa: number, producto: number, estado: string, entrega: string | null, precio: string) => {
      await pool.query(
        `WITH pedido AS (
           INSERT INTO pedidos (consumidor_id, cooperativa_id, estado, total, fecha_entrega)
           VALUES (1, $1, $2, $4::numeric * 2, $3) RETURNING id
         ) INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario)
           SELECT id, $5, 2, $4::numeric FROM pedido`, [cooperativa, estado, entrega, precio, producto],
      );
    };
    await guardar(1, 7, 'entregado', '2026-12-01T02:59:59Z', '1.23');
    await guardar(1, 7, 'entregado', '2026-12-01T03:00:00Z', '4.56');
    await guardar(1, 7, 'entregado', '2026-12-30T12:00:00Z', '0.20');
    await guardar(1, 8, 'entregado', '2026-12-20T12:00:00Z', '5.00');
    await guardar(1, 7, 'preparado', null, '20.00');
    await guardar(1, 7, 'cancelado', null, '13.00');
    await guardar(1, 7, 'entregado', null, '10.00');
    await guardar(2, 9, 'entregado', '2026-12-15T00:00:00Z', '100.00');
    await pool.query('UPDATE productos SET precio = 99 WHERE id = 7');

    const ruta = '/cooperativa/ventas';
    const noviembre = { mes: '2026-11', producto_id: 7, producto: 'Producto test', unidades: '2', importe: '2.46' };
    const diciembre = [
      { mes: '2026-12', producto_id: 7, producto: 'Producto test', unidades: '4', importe: '9.52' },
      { mes: '2026-12', producto_id: 8, producto: 'Segundo test', unidades: '2', importe: '10.00' },
    ];
    expect((await autorizar(request(app).get(ruta), propia)).body).toEqual([...diciembre, noviembre]);
    expect((await autorizar(request(app).get(ruta + '?mes=2026-12'), propia)).body).toEqual(diciembre);
    expect((await autorizar(request(app).get(ruta + '?mes=2026-11'), otra)).body).toEqual([]);
    expect((await autorizar(request(app).get(ruta), otra)).body).toEqual([
      { mes: '2026-12', producto_id: 9, producto: 'Otra cooperativa', unidades: '2', importe: '200.00' },
    ]);
  });
});
