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
const usuarioCooperativa = { id: 2, rol: 'cooperativa', cooperativa_id: 21 };

beforeEach(() => {
  consulta.mockReset();
  vi.stubEnv('JWT_CLAVE_BASE64', randomBytes(32).toString('base64'));
  vi.stubEnv('JWT_EMISOR', 'feria-andina-pruebas');
  vi.stubEnv('JWT_AUDIENCIA', 'feria-andina-api');
});

afterEach(() => vi.unstubAllEnvs());

async function loginCooperativa(): Promise<string> {
  consulta.mockResolvedValueOnce([{ ...usuarioCooperativa, contrasena_hash: await hash(contrasena, 4) }]);
  const respuesta = await request(app).post('/auth/login').send({ correo: ' COOPERATIVA@EXAMPLE.TEST ', contrasena });
  expect(respuesta.status).toBe(200);
  expect(respuesta.headers['cache-control']).toBe('no-store');
  expect(respuesta.body).toEqual({ token: expect.any(String), expires_in: 3600, usuario: usuarioCooperativa });
  expect(consulta.mock.calls[0]?.[1]).toEqual([correo]);
  return (respuesta.body as { token: string }).token;
}

describe('Contratos HTTP del MVP con persistencia simulada', () => {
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
    const autoasignacion = await request(app).post('/auth/login').send({ correo, contrasena, rol: 'cooperativa' });
    const larga = await request(app).post('/auth/login').send({ correo, contrasena: 'á'.repeat(37) });
    expect(autoasignacion.status).toBe(400);
    expect(larga.status).toBe(400);
    expect(consulta).not.toHaveBeenCalled();
  });

  it('emite un JWT válido y usa la cooperativa hidratada desde PostgreSQL para las ventas', async () => {
    const token = await loginCooperativa();
    consulta.mockResolvedValueOnce([{ ...usuarioCooperativa, cooperativa_id: 22 }]).mockResolvedValueOnce([]);
    const respuesta = await request(app).get('/cooperativa/ventas?mes=2026-12&cooperativa_id=9')
      .auth(token, { type: 'bearer' });
    expect(respuesta.status).toBe(200);
    expect(consulta.mock.calls[2]?.[1]).toEqual([22, '2026-12-01']);
  });

  it('rechaza mes inválido, precios con más de dos decimales y pertenencia en el cuerpo', async () => {
    const token = await loginCooperativa();
    consulta.mockResolvedValue([usuarioCooperativa]);
    const mes = await request(app).get('/cooperativa/ventas?mes=2026-13').auth(token, { type: 'bearer' });
    const alta = await request(app).post('/cooperativa/productos').auth(token, { type: 'bearer' })
      .send({ nombre: 'Producto', precio: 1.001, stock: 1 });
    const ambito = await request(app).post('/cooperativa/productos').auth(token, { type: 'bearer' })
      .send({ nombre: 'Producto', precio: 1, stock: 1, cooperativa_id: 2 });
    expect([mes.status, alta.status, ambito.status]).toEqual([400, 400, 400]);
    expect(consulta).toHaveBeenCalledTimes(4);
  });

  it('responde 403 a una cuenta de cooperativa sin asociación activa', async () => {
    const token = await loginCooperativa();
    consulta.mockResolvedValueOnce([{ ...usuarioCooperativa, cooperativa_id: null }]);
    const respuesta = await request(app).get('/cooperativa/productos').auth(token, { type: 'bearer' });
    expect(respuesta.status).toBe(403);
    expect(consulta).toHaveBeenCalledTimes(2);
  });
});
