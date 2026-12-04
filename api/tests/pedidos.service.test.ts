import { Client, type PoolClient } from 'pg';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Caracterización unitaria del servicio: sin conexiones ni consultas reales.
vi.mock('../src/config/basedatos.js', () => ({ enTransaccion: vi.fn() }));
vi.mock('../src/models/cooperativas.model.js', () => ({ buscarCooperativaPedido: vi.fn() }));
vi.mock('../src/models/productos.model.js', () => ({ buscarProductosPedido: vi.fn() }));
vi.mock('../src/models/pedidos.model.js', () => ({ insertarPedido: vi.fn(), insertarDetalle: vi.fn() }));

import { enTransaccion } from '../src/config/basedatos.js';
import { buscarCooperativaPedido } from '../src/models/cooperativas.model.js';
import { buscarProductosPedido } from '../src/models/productos.model.js';
import { insertarPedido, insertarDetalle } from '../src/models/pedidos.model.js';
import { crearPedido } from '../src/services/pedidos.service.js';
import type { Pedido } from '../src/types/pedido.js';

// Cliente tipado, nunca conectado; todos los modelos están simulados.
const cliente: PoolClient = Object.assign(new Client(), { release: vi.fn() });
const fases: string[] = [];
const entrada = {
  cooperativa_id: 3,
  items: [{ producto_id: 18, cantidad: 2 }, { producto_id: 12, cantidad: 1 }],
};
const cabecera = {
  id: 105, consumidor_id: 42, cooperativa_id: 3, estado: 'pendiente', total: '0.50',
  fecha_creacion: new Date('2026-12-04T10:20:30.456-03:00'),
  fecha_actualizacion: new Date('2026-12-04T15:21:31.789Z'),
} satisfies Awaited<ReturnType<typeof insertarPedido>>;
const detalles = [
  { id: 302, pedido_id: 105, producto_id: 18, cantidad: 2, precio_unitario: '0.20' },
  { id: 301, pedido_id: 105, producto_id: 12, cantidad: 1, precio_unitario: '0.10' },
];
const esperado: Pedido = {
  id: 105, consumidor_id: 42, cooperativa_id: 3, estado: 'pendiente', total: 0.5,
  fecha_creacion: '2026-12-04T13:20:30.456Z',
  fecha_actualizacion: '2026-12-04T15:21:31.789Z',
  items: [
    { id: 302, pedido_id: 105, producto_id: 18, cantidad: 2, precio_unitario: 0.2 },
    { id: 301, pedido_id: 105, producto_id: 12, cantidad: 1, precio_unitario: 0.1 },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
  fases.length = 0;
  vi.mocked(enTransaccion).mockImplementation(async <T>(operacion: (conexion: PoolClient) => Promise<T>): Promise<T> => {
    fases.push('inicio_callback');
    try {
      const respuesta = await operacion(cliente);
      fases.push('fin_callback');
      return respuesta;
    } catch (error: unknown) {
      fases.push('error_callback');
      throw error;
    }
  });
  vi.mocked(buscarCooperativaPedido).mockResolvedValue({ id: 3, activa: true });
  vi.mocked(buscarProductosPedido).mockResolvedValue([
    { id: 12, cooperativa_id: 3, activo: true, precio: '0.10', stock: 5 },
    { id: 18, cooperativa_id: 3, activo: true, precio: '0.20', stock: 5 },
  ]);
  vi.mocked(insertarPedido).mockResolvedValue(cabecera);
  for (const detalle of detalles) vi.mocked(insertarDetalle).mockResolvedValueOnce(detalle);
});

describe('DTO de crearPedido: caracterización previa a R2, sin PostgreSQL', () => {
  it('conserva todos los campos, importes numéricos, fechas UTC con milisegundos y orden de detalles', async () => {
    const respuesta = await crearPedido(entrada, 42);
    expect(respuesta).toStrictEqual(esperado);
    expect(vi.mocked(insertarDetalle).mock.calls.map((llamada) => llamada[2].producto_id)).toEqual([18, 12]);
    expect(fases).toEqual(['inicio_callback', 'fin_callback']);
  });

  it('conserva cero como número tanto en el total como en cada precio unitario', async () => {
    vi.mocked(buscarProductosPedido).mockResolvedValue([
      { id: 12, cooperativa_id: 3, activo: true, precio: '0.00', stock: 5 },
      { id: 18, cooperativa_id: 3, activo: true, precio: '0.00', stock: 5 },
    ]);
    vi.mocked(insertarPedido).mockResolvedValue({ ...cabecera, total: '0.00' });
    vi.mocked(insertarDetalle).mockReset();
    for (const detalle of detalles) {
      vi.mocked(insertarDetalle).mockResolvedValueOnce({ ...detalle, precio_unitario: '0.00' });
    }
    expect(await crearPedido(entrada, 42)).toStrictEqual({
      ...esperado, total: 0,
      items: esperado.items.map((item) => ({ ...item, precio_unitario: 0 })),
    });
  });

  it.each(['fecha_creacion', 'fecha_actualizacion'] as const)(
    'propaga un fallo al formatear %s antes de finalizar el callback transaccional', async (campo) => {
      vi.mocked(insertarPedido).mockResolvedValue({ ...cabecera, [campo]: new Date(NaN) });
      await expect(crearPedido(entrada, 42)).rejects.toThrow(RangeError);
      expect(fases).toEqual(['inicio_callback', 'error_callback']);
    },
  );
});
