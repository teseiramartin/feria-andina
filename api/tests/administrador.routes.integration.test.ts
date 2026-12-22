import { randomBytes } from 'node:crypto';
import { hash } from 'bcryptjs';
import type { Express } from 'express';
import type { Pool } from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { abrirBasePrueba, cargarDatosPrueba } from './basePrueba.js';

let pool: Pool;
let app: Express;
let cerrarAplicacion: (() => Promise<void>) | undefined;
const contrasena = randomBytes(18).toString('hex');
let contrasenaHash: string;
const recursos = ['/admin/resumen', '/admin/productos', '/admin/pedidos'];
const sinPedidos = { pendiente: 0, recibido: 0, preparado: 0, entregado: 0, cancelado: 0 };

beforeAll(async () => {
  pool = abrirBasePrueba();
  process.env.JWT_CLAVE_BASE64 = randomBytes(32).toString('base64');
  process.env.JWT_EMISOR = 'feria-andina-integracion';
  process.env.JWT_AUDIENCIA = 'panel-integracion';
  contrasenaHash = await hash(contrasena, 4);
  ({ app } = await import('../src/app.js'));
  cerrarAplicacion = (await import('../src/config/basedatos.js')).cerrarBaseDatos;
});

beforeEach(async () => {
  // Esta función verifica la identidad, el marcador exclusivo y la versión antes de escribir.
  await cargarDatosPrueba(pool);
  await pool.query(
    `UPDATE usuarios SET correo = 'comprador@example.test', contrasena_hash = $1 WHERE id = 1`, [contrasenaHash],
  );
  await pool.query(
    `UPDATE usuarios SET correo = 'cooperativa@example.test', contrasena_hash = $1, cooperativa_id = 1 WHERE id = 2`,
    [contrasenaHash],
  );
  await pool.query(
    `INSERT INTO usuarios (id, nombre, rol, correo, contrasena_hash)
     VALUES (3, 'Ana', 'administrador', 'panel@example.test', $1)`, [contrasenaHash],
  );
  await pool.query("INSERT INTO cooperativas (id, nombre) VALUES (3, 'Vacía')");
  await pool.query('UPDATE cooperativas SET activa = false WHERE id = 2');
  await pool.query('UPDATE productos SET activo = false WHERE id = 8');
  await pool.query(`INSERT INTO pedidos (id, consumidor_id, cooperativa_id, estado, total, fecha_creacion) VALUES
    (101, 1, 1, 'pendiente', 0.10, '2026-12-01T12:00Z'),
    (102, 1, 1, 'confirmado', 0.20, '2026-12-02T12:00Z'),
    (103, 1, 1, 'en_preparacion', 0.30, '2026-12-02T12:00Z'),
    (104, 1, 2, 'recibido', 100.00, '2026-12-03T12:00Z'),
    (105, 1, 2, 'cancelado', 200.00, '2026-12-04T12:00Z')`);
});

afterAll(async () => {
  try { await cerrarAplicacion?.(); } finally { await pool?.end(); }
});

async function ingresar(cuenta = 'panel') {
  const agente = request.agent(app);
  await agente.post('/auth/login').set('X-Feria-CSRF', '1')
    .send({ correo: cuenta + '@example.test', contrasena }).expect(200);
  return agente;
}

describe('Panel global de solo lectura', () => {
  it('reúne ambas cooperativas sin duplicar totales, incluye inactivas y excluye productos dados de baja', async () => {
    const admin = await ingresar();
    const sesion = await admin.get('/auth/me').expect(200);
    expect(sesion.body.usuario).toEqual({ id: 3, nombre: 'Ana', rol: 'administrador', cooperativa_id: null });
    const resumen = await admin.get('/admin/resumen').expect(200).expect('Cache-Control', 'no-store');
    expect(resumen.body).toEqual({
      cooperativas: [
        { id: 1, nombre: 'Cooperativa test', activa: true },
        { id: 2, nombre: 'Otra test', activa: false },
        { id: 3, nombre: 'Vacía', activa: true },
      ],
      disponibles: 2, agotados: 1, pedidos: { ...sinPedidos, pendiente: 1, recibido: 3, cancelado: 1 },
    });
    const productos = await admin.get('/admin/productos').expect(200);
    expect(productos.body).toHaveLength(3);
    const pedidos = await admin.get('/admin/pedidos').expect(200);
    expect(pedidos.body).toHaveLength(5);
    expect(pedidos.body[0]).toEqual({
      id: 105, cooperativa_id: 2, cooperativa_nombre: 'Otra test', estado: 'cancelado',
      total: 200, fecha_creacion: '2026-12-04T12:00:00.000Z',
    });
  });

  it('filtra las tres vistas, conserva las opciones, el orden y los importes históricos', async () => {
    const admin = await ingresar();
    const resumen = await admin.get('/admin/resumen?cooperativaId=1').expect(200);
    expect(resumen.body.cooperativas).toHaveLength(3);
    expect(resumen.body).toMatchObject({
      disponibles: 1, agotados: 1, pedidos: { ...sinPedidos, pendiente: 1, recibido: 2 },
    });
    const productos = await admin.get('/admin/productos?cooperativaId=1').expect(200);
    expect(productos.body).toEqual([
      { id: 10, cooperativa_id: 1, cooperativa_nombre: 'Cooperativa test', nombre: 'Sin stock', stock: 0 },
      { id: 7, cooperativa_id: 1, cooperativa_nombre: 'Cooperativa test', nombre: 'Producto test', stock: 5 },
    ]);
    const pedidos = await admin.get('/admin/pedidos?cooperativaId=1').expect(200);
    expect(pedidos.body).toMatchObject([
      { id: 103, estado: 'recibido', total: 0.30 },
      { id: 102, estado: 'recibido', total: 0.20 },
      { id: 101, estado: 'pendiente', total: 0.10 },
    ]);
    const vacia = await admin.get('/admin/resumen?cooperativaId=3').expect(200);
    expect(vacia.body).toMatchObject({ disponibles: 0, agotados: 0, pedidos: sinPedidos });
    await admin.get('/admin/productos?cooperativaId=3').expect(200, []);
    await admin.get('/admin/pedidos?cooperativaId=3').expect(200, []);
  });

  it.each(recursos)('protege %s en la API antes de validar el filtro', async (ruta) => {
    await request(app).get(ruta).expect(401);
    for (const cuenta of ['comprador', 'cooperativa']) {
      const navegador = await ingresar(cuenta);
      await navegador.get(ruta).expect(403);
      await navegador.get(ruta + '?cooperativaId=0').expect(403);
    }
    const admin = await ingresar();
    for (const filtro of ['0', '1.5', '2147483648', '2&cooperativaId=1', '2&rol=administrador']) {
      await admin.get(ruta + '?cooperativaId=' + filtro).expect(400);
    }
    await admin.get(ruta + '?cooperativaId=9999').expect(404);
  });

  it('impide la autoasignación de rol y el acceso del administrador a operaciones de otros roles', async () => {
    await request(app).post('/auth/login').set('X-Feria-CSRF', '1')
      .send({ correo: 'comprador@example.test', contrasena, rol: 'administrador' }).expect(400);
    const admin = await ingresar();
    await admin.get('/pedidos').expect(403);
    await admin.get('/pedidos?limite=10').expect(403);
    await admin.get('/pedidos/101').expect(403);
    await admin.post('/pedidos/101/confirmacion').set('X-Feria-CSRF', '1').expect(403);
    await admin.patch('/pedidos/104/estado').set('X-Feria-CSRF', '1').send({ estado: 'preparado' }).expect(403);
    await admin.post('/cooperativa/productos').set('X-Feria-CSRF', '1').send({}).expect(403);
    await admin.get('/cooperativa/ventas').expect(403);
    await expect(pool.query('UPDATE usuarios SET cooperativa_id = 1 WHERE id = 3'))
      .rejects.toMatchObject({ code: '23514' });
    await pool.query("UPDATE usuarios SET rol = 'consumidor' WHERE id = 3");
    await admin.get('/admin/resumen').expect(403);
    await pool.query('UPDATE usuarios SET habilitado = false WHERE id = 3');
    await admin.get('/admin/resumen').expect(401);
  });
});
