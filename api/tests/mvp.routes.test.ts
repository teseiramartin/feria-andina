import { randomBytes } from 'node:crypto';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/basedatos.js', () => ({ consultar: vi.fn() }));

import { app } from '../src/app.js';
import { consultar } from '../src/config/basedatos.js';

const consulta = vi.mocked(consultar);
const contrasena = randomBytes(18).toString('hex');
const correo = 'cooperativa@example.test';
const usuarioCooperativa = { id: 2, nombre: 'Sol de la Puna', rol: 'cooperativa', cooperativa_id: 21 };

beforeEach(() => {
  consulta.mockReset();
  vi.stubEnv('JWT_CLAVE_BASE64', randomBytes(32).toString('base64'));
  vi.stubEnv('JWT_EMISOR', 'feria-andina-pruebas');
  vi.stubEnv('JWT_AUDIENCIA', 'feria-andina-api');
});

afterEach(() => vi.unstubAllEnvs());

async function loginCooperativa(): Promise<string> {
  consulta.mockResolvedValueOnce([{ ...usuarioCooperativa, contrasena_hash: await hash(contrasena, 4) }]);
  const respuesta = await request(app).post('/auth/login').set('X-Feria-CSRF', '1').send({ correo: ' COOPERATIVA@EXAMPLE.TEST ', contrasena });
  expect(respuesta.status).toBe(200);
  expect(respuesta.headers['cache-control']).toBe('no-store');
  expect(respuesta.body).toEqual({ expires_in: 3600, usuario: usuarioCooperativa });
  expect(consulta.mock.calls[0]?.[1]).toEqual([correo]);
  const [cookie] = respuesta.get('Set-Cookie') ?? [];
  if (!cookie) throw new Error('Falta la cookie de sesión');
  return cookie.split(';')[0]!;
}

describe('Contratos HTTP del MVP con persistencia simulada', () => {
  it('restaura el usuario vigente sin renovar el JWT y elimina la cookie al salir', async () => {
    const cookie = await loginCooperativa();
    const vigente = { ...usuarioCooperativa, nombre: 'Raíces Andinas', cooperativa_id: 22 };
    consulta.mockResolvedValueOnce([vigente]);
    const actual = await request(app).get('/auth/me').set('Cookie', cookie).expect(200);
    expect(actual.headers['cache-control']).toBe('no-store');
    expect(actual.headers['set-cookie']).toBeUndefined();
    expect(actual.body).toEqual({ usuario: vigente, expires_in: expect.any(Number) });
    expect(actual.body.expires_in).toBeGreaterThan(0);
    expect(actual.body.expires_in).toBeLessThanOrEqual(3600);
    const salida = await request(app).post('/auth/logout').set('Cookie', cookie).set('X-Feria-CSRF', '1').expect(204);
    expect(salida.get('Set-Cookie')?.[0]).toContain('feria_sesion=; Path=/; Expires=Thu, 01 Jan 1970');
    await request(app).get('/auth/me').expect(401);
  });

  it('no restaura una cooperativa desactivada ni una cuenta deshabilitada', async () => {
    const cookie = await loginCooperativa();
    consulta.mockResolvedValueOnce([{ ...usuarioCooperativa, cooperativa_id: null }]).mockResolvedValueOnce([]);
    await request(app).get('/auth/me').set('Cookie', cookie).expect(401);
    await request(app).get('/auth/me').set('Cookie', cookie).expect(401);
  });

  it('limita la cookie de producción al host y a HTTPS', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    consulta.mockResolvedValueOnce([{ ...usuarioCooperativa, contrasena_hash: await hash(contrasena, 4) }]);
    const ingreso = await request(app).post('/auth/login').set('X-Feria-CSRF', '1')
      .set('Host', 'feria.test').set('Origin', 'https://feria.test').send({ correo, contrasena }).expect(200);
    const cookie = ingreso.get('Set-Cookie')?.[0];
    expect(cookie).toMatch(/^__Host-feria_sesion=.+; Max-Age=3600; Path=\/; .+; HttpOnly; Secure; SameSite=Strict$/);
    expect(cookie).not.toContain('Domain=');
  });

  it.each(['/auth/login', '/auth/logout', '/pedidos', '/cooperativa/productos'])(
    'bloquea escrituras sin cabecera o desde otro origen en %s', async (ruta) => {
      await request(app).post(ruta).expect(403);
      await request(app).post(ruta).set('X-Feria-CSRF', '1').set('Origin', 'https://otro.test').expect(403);
      await request(app).post(ruta).set('X-Feria-CSRF', '1').set('Sec-Fetch-Site', 'same-site').expect(403);
      expect(consulta).not.toHaveBeenCalled();
    },
  );

  it('lista cooperativas activas sin autenticación', async () => {
    consulta.mockResolvedValueOnce([{ id: 21, nombre: 'Cooperativa' }]);
    const respuesta = await request(app).get('/cooperativas');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([{ id: 21, nombre: 'Cooperativa' }]);
    expect(consulta).toHaveBeenCalledWith(
      'SELECT id, nombre FROM cooperativas WHERE activa = $1 ORDER BY nombre ASC, id ASC', [true],
    );
  });

  it('rechaza campos ajenos a login y contraseñas que bcrypt truncaría', async () => {
    const autoasignacion = await request(app).post('/auth/login').set('X-Feria-CSRF', '1').send({ correo, contrasena, rol: 'cooperativa' });
    const larga = await request(app).post('/auth/login').set('X-Feria-CSRF', '1').send({ correo, contrasena: 'á'.repeat(37) });
    expect(autoasignacion.status).toBe(400);
    expect(larga.status).toBe(400);
    expect(consulta).not.toHaveBeenCalled();
  });

  it('emite un JWT válido y usa la cooperativa hidratada desde PostgreSQL para las ventas', async () => {
    const cookie = await loginCooperativa();
    consulta.mockResolvedValueOnce([{ ...usuarioCooperativa, cooperativa_id: 22 }]).mockResolvedValueOnce([]);
    const respuesta = await request(app).get('/cooperativa/ventas?mes=2026-12&cooperativa_id=9')
      .set('Cookie', cookie).set('X-Feria-CSRF', '1');
    expect(respuesta.status).toBe(200);
    expect(consulta.mock.calls[2]?.[1]).toEqual([22, '2026-12-01']);
  });

  it('rechaza mes inválido, precios con más de dos decimales y pertenencia en el cuerpo', async () => {
    const cookie = await loginCooperativa();
    consulta.mockResolvedValue([usuarioCooperativa]);
    const mes = await request(app).get('/cooperativa/ventas?mes=2026-13').set('Cookie', cookie).set('X-Feria-CSRF', '1');
    const alta = await request(app).post('/cooperativa/productos').set('Cookie', cookie).set('X-Feria-CSRF', '1')
      .send({ nombre: 'Producto', precio: 1.001, stock: 1 });
    const ambito = await request(app).post('/cooperativa/productos').set('Cookie', cookie).set('X-Feria-CSRF', '1')
      .send({ nombre: 'Producto', precio: 1, stock: 1, cooperativa_id: 2 });
    expect([mes.status, alta.status, ambito.status]).toEqual([400, 400, 400]);
    expect(consulta).toHaveBeenCalledTimes(4);
  });

  it('responde 403 a una cuenta de cooperativa sin asociación activa', async () => {
    const cookie = await loginCooperativa();
    consulta.mockResolvedValueOnce([{ ...usuarioCooperativa, cooperativa_id: null }]);
    const respuesta = await request(app).get('/cooperativa/productos').set('Cookie', cookie).set('X-Feria-CSRF', '1');
    expect(respuesta.status).toBe(403);
    expect(consulta).toHaveBeenCalledTimes(2);
  });
});
