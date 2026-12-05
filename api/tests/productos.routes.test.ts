import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Solo se reemplaza el acceso a PostgreSQL: se ejecutan todas las capas de la API.
vi.mock('../src/config/basedatos.js', () => ({ consultar: vi.fn() }));

import { app } from '../src/app.js';
import { consultar } from '../src/config/basedatos.js';

const consultaSimulada = vi.mocked(consultar);
const producto = { id: 7, nombre: 'Poncho de llama', precio: '45000.50', stock: 3 };

beforeEach(() => {
  consultaSimulada.mockReset();
});

describe('GET /productos', () => {
  it('devuelve el DTO con precio numérico y conserva productos sin stock', async () => {
    consultaSimulada.mockResolvedValueOnce([{ existe: true }]).mockResolvedValueOnce([
      producto,
      { id: 8, nombre: 'Queso de cabra', precio: '1800.00', stock: 0 },
    ]);

    const respuesta = await request(app).get('/productos?cooperativaId=3');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([
      { ...producto, precio: 45000.5 },
      { id: 8, nombre: 'Queso de cabra', precio: 1800, stock: 0 },
    ]);
    expect(consultaSimulada.mock.calls[0]?.[1]).toEqual([3]);
    expect(consultaSimulada.mock.calls[1]?.[1]).toEqual([3, 20, 0]);
  });

  it('pagina de a veinte y conserva un orden determinístico por nombre e ID', async () => {
    consultaSimulada.mockResolvedValueOnce([{ existe: true }]).mockResolvedValueOnce([producto]);

    const respuesta = await request(app).get('/productos?cooperativaId=4&pagina=2');

    expect(respuesta.status).toBe(200);
    const [sql, parametros] = consultaSimulada.mock.calls[1] ?? [];
    expect(parametros).toEqual([4, 20, 20]);
    expect(sql).toMatch(/SELECT id, nombre, precio, stock\s+FROM productos/);
    expect(sql).toMatch(/WHERE cooperativa_id = \$1 AND activo/);
    expect(sql).toMatch(/ORDER BY nombre ASC, id ASC/);
    expect(sql).toMatch(/LIMIT \$2 OFFSET \$3/);
    expect(sql).not.toContain('SELECT *');
    expect(consultaSimulada.mock.calls[0]?.[0]).toContain('WHERE id = $1 AND activa');
  });

  it('acepta pagina=1 explícita y devuelve arreglo vacío si la cooperativa existe', async () => {
    consultaSimulada.mockResolvedValueOnce([{ existe: true }]).mockResolvedValueOnce([]);
    const respuesta = await request(app).get('/productos?cooperativaId=3&pagina=1');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
    expect(consultaSimulada.mock.calls[1]?.[1]).toEqual([3, 20, 0]);
  });

  it('devuelve 200 [] para una página sin resultados', async () => {
    consultaSimulada.mockResolvedValueOnce([{ existe: true }]).mockResolvedValueOnce([]);
    const respuesta = await request(app).get('/productos?cooperativaId=3&pagina=10');
    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([]);
  });

  it('devuelve 404 sin consultar productos si la cooperativa no existe', async () => {
    consultaSimulada.mockResolvedValueOnce([{ existe: false }]);
    const respuesta = await request(app).get('/productos?cooperativaId=3');
    expect(respuesta.status).toBe(404);
    expect(respuesta.body).toEqual({ error: 'Cooperativa no encontrada' });
    expect(consultaSimulada).toHaveBeenCalledTimes(1);
  });

  it.each([
    '', '?pagina=1', '?cooperativaId=', '?cooperativaId=abc', '?cooperativaId=0',
    '?cooperativaId=-1', '?cooperativaId=1.5', '?cooperativaId=1e2',
    '?cooperativaId=0x10', '?cooperativaId=%203%20', '?cooperativaId=2147483648',
    '?cooperativaId=9007199254740992', '?cooperativaId=1&cooperativaId=2',
    '?cooperativaId[x]=1', '?cooperativaId[]=1', '?cooperativaId=1%20OR%201=1',
  ])('rechaza cooperativaId inválido: %s, sin consultar PostgreSQL', async (query) => {
    const respuesta = await request(app).get(`/productos${query}`);
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'cooperativaId inválido' });
    expect(consultaSimulada).not.toHaveBeenCalled();
  });

  it.each([
    '', 'abc', '0', '-1', '1.5', '1e2', 'Infinity', 'NaN', '%20',
    '450359962737050', '1&pagina=2',
  ])('rechaza pagina inválida: %s, sin consultar PostgreSQL', async (pagina) => {
    const respuesta = await request(app).get(`/productos?cooperativaId=3&pagina=${pagina}`);
    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'pagina inválida' });
    expect(consultaSimulada).not.toHaveBeenCalled();
  });

  it('rechaza pagina como objeto', async () => {
    const respuesta = await request(app).get('/productos?cooperativaId=3&pagina[x]=1');
    expect(respuesta.status).toBe(400);
    expect(consultaSimulada).not.toHaveBeenCalled();
  });

  it.each(['cooperativa', 'productos'])('oculta el error interno al consultar %s', async (capa) => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const errorInterno = new Error('Detalle interno simulado que no debe salir al cliente');
    if (capa === 'productos') consultaSimulada.mockResolvedValueOnce([{ existe: true }]);
    consultaSimulada.mockRejectedValueOnce(errorInterno);

    const respuesta = await request(app).get('/productos?cooperativaId=3');

    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
    expect(respuesta.text).not.toContain(errorInterno.message);
    expect(respuesta.body).not.toHaveProperty('stack');
    expect(registro).toHaveBeenCalledWith('Error interno al consultar el catálogo');
  });

  it('no publica un precio no finito recibido de la base', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    consultaSimulada.mockResolvedValueOnce([{ existe: true }])
      .mockResolvedValueOnce([{ ...producto, precio: 'NaN' }]);
    const respuesta = await request(app).get('/productos?cooperativaId=3');
    expect(respuesta.status).toBe(500);
    expect(respuesta.body).toEqual({ error: 'Error interno del servidor' });
  });
});
