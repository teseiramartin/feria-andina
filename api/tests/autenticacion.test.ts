import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { SignJWT } from 'jose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/models/usuarios.model.js', () => ({ buscarUsuarioHabilitado: vi.fn() }));
import { buscarUsuarioHabilitado } from '../src/models/usuarios.model.js';
import { app } from '../src/app.js';

const clave = randomBytes(32);
const buscarUsuario = vi.mocked(buscarUsuarioHabilitado);
async function token(opciones: { sub?: string; exp?: number; emisor?: string; audiencia?: string; algoritmo?: string; clave?: Uint8Array } = {}) {
  return new SignJWT().setProtectedHeader({ alg: opciones.algoritmo ?? 'HS256' })
    .setSubject(opciones.sub ?? '1').setIssuedAt()
    .setIssuer(opciones.emisor ?? 'feria-andina-test').setAudience(opciones.audiencia ?? 'pedidos-test')
    .setExpirationTime(opciones.exp ?? Math.floor(Date.now() / 1000) + 60).sign(opciones.clave ?? clave);
}

beforeEach(() => {
  vi.stubEnv('JWT_CLAVE_BASE64', clave.toString('base64'));
  vi.stubEnv('JWT_EMISOR', 'feria-andina-test');
  vi.stubEnv('JWT_AUDIENCIA', 'pedidos-test');
  buscarUsuario.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe('autenticación y rol antes de analizar el cuerpo (unitarios; usuario simulado)', () => {
  it.each([undefined, 'otra=abc', 'feria_sesion=abc', 'feria_sesion=a; feria_sesion=b'])(
    'rechaza credencial %s con 401 sin consultar usuarios', async (cabecera) => {
      const peticion = request(app).post('/pedidos').set('X-Feria-CSRF', '1');
      if (cabecera) peticion.set('Cookie', cabecera);
      const respuesta = await peticion.set('Content-Type', 'application/json').send('{');
      expect(respuesta.status).toBe(401);
      expect(buscarUsuario).not.toHaveBeenCalled();
      expect(respuesta.body.error.codigo).toBe('NO_AUTENTICADO');
    },
  );
  it.each([
    { exp: 1 }, { emisor: 'otro' }, { audiencia: 'otra' }, { sub: '0' },
    { sub: '1.5' }, { sub: '2147483648' }, { clave: randomBytes(32) },
    { algoritmo: 'HS384', clave: randomBytes(48) },
  ])('rechaza JWT firmado pero inválido %#', async (opciones) => {
    const respuesta = await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + await token(opciones)).send({});
    expect(respuesta.status).toBe(401);
    expect(buscarUsuario).not.toHaveBeenCalled();
  });
  it('rechaza usuario inexistente o deshabilitado', async () => {
    buscarUsuario.mockResolvedValue(undefined);
    const respuesta = await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + await token()).send({});
    expect(respuesta.status).toBe(401);
    expect(buscarUsuario).toHaveBeenCalledWith(1);
  });
  it('rechaza rol cooperativa antes de analizar JSON malformado', async () => {
    buscarUsuario.mockResolvedValue({ id: 1, nombre: 'Sol de la Puna', rol: 'cooperativa', cooperativa_id: 1 });
    const respuesta = await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + await token())
      .set('Content-Type', 'application/json').send('{');
    expect(respuesta.status).toBe(403);
  });
  it.each([
    ['application/json', '{', 400], ['text/plain', '{}', 415],
    ['application/json', JSON.stringify({ relleno: 'x'.repeat(16 * 1024) }), 413],
  ])('consumidor: formato %s produce %s', async (tipo, cuerpo, estado) => {
    buscarUsuario.mockResolvedValue({ id: 1, nombre: 'Ana López', rol: 'consumidor', cooperativa_id: null });
    const respuesta = await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + await token())
      .set('Content-Type', tipo).send(cuerpo);
    expect(respuesta.status).toBe(estado);
    expect(respuesta.body.error).toHaveProperty('codigo');
    expect(respuesta.body.error).not.toHaveProperty('stack');
  });
  it('falta de configuración no filtra detalles ni habilita un bypass', async () => {
    vi.stubEnv('JWT_CLAVE_BASE64', undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const respuesta = await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + await token()).send({});
    expect(respuesta.status).toBe(500);
    expect(respuesta.body.error.mensaje).toBe('Error interno del servidor');
    expect(buscarUsuario).not.toHaveBeenCalled();
  });
  it('admite exactamente 16 KiB y rechaza un byte adicional antes de validar campos', async () => {
    buscarUsuario.mockResolvedValue({ id: 1, nombre: 'Ana López', rol: 'consumidor', cooperativa_id: null });
    const credencial = await token();
    const limite = '{}'.padEnd(16 * 1024, ' ');
    const aceptadoPorParser = await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + credencial)
      .set('Content-Type', 'application/json').send(limite);
    expect(aceptadoPorParser.status).toBe(400);
    expect(aceptadoPorParser.body.error.mensaje).toBe('Se requieren únicamente cooperativa_id e items');
    const excedido = await request(app).post('/pedidos').set('X-Feria-CSRF', '1').set('Cookie', 'feria_sesion=' + credencial)
      .set('Content-Type', 'application/json').send(`${limite} `);
    expect(excedido.status).toBe(413);
  });
});
