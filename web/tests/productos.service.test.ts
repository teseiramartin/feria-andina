import { describe, expect, it, vi } from 'vitest';
import { obtenerProductos } from '../src/services/productos.service';

describe('servicio de productos', () => {
  it('envía cooperativa, página y señal de cancelación', async () => {
    const fetchSimulado = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchSimulado);
    const signal = new AbortController().signal;
    expect(await obtenerProductos({ cooperativaId: 3, pagina: 2 }, signal)).toEqual([]);
    expect(fetchSimulado).toHaveBeenCalledWith('/api/productos?cooperativaId=3&pagina=2', { signal });
  });

  it.each([
    {}, [{ id: 1, nombre: 'Poncho', precio: '1500', stock: 1 }],
    [{ id: 1, nombre: 'Poncho', precio: 1500, stock: -1 }],
  ])('rechaza datos incompatibles con el contrato: %j', async (datos) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(datos))));
    await expect(obtenerProductos({ cooperativaId: 1, pagina: 1 }, new AbortController().signal))
      .rejects.toThrow('La respuesta del catálogo no tiene el formato esperado');
  });

  it('usa un error genérico si la respuesta HTTP no tiene un mensaje válido', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));
    await expect(obtenerProductos({ cooperativaId: 1, pagina: 1 }, new AbortController().signal))
      .rejects.toThrow('No se pudo cargar el catálogo');
  });

  it('muestra un error comprensible cuando el proxy devuelve una respuesta sin JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Backend no disponible', { status: 502 })));
    await expect(obtenerProductos({ cooperativaId: 1, pagina: 1 }, new AbortController().signal))
      .rejects.toThrow('No se pudo cargar el catálogo');
  });
});
