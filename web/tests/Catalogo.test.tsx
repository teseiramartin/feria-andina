import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Catalogo } from '../src/pages/productos/Catalogo';
import { crearStore } from '../src/store';
import type { Producto } from '../src/types/producto';

const fetchSimulado = vi.fn<typeof fetch>();
const primeraPagina: Producto[] = Array.from({ length: 20 }, (_, indice) => ({
  id: indice + 1, nombre: `Producto ${indice + 1}`, precio: 1500, stock: indice,
}));
const ultimaPagina: Producto[] = [{ id: 21, nombre: 'Último producto', precio: 2500, stock: 2 }];
const respuesta = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), {
  status, headers: { 'Content-Type': 'application/json' },
});

beforeEach(() => {
  fetchSimulado.mockReset();
  vi.stubGlobal('fetch', fetchSimulado);
});

function montarCatalogo() {
  const store = crearStore();
  return {
    store,
    ...render(<Provider store={store}><Catalogo cooperativaId={1} /></Provider>),
  };
}

describe('Catalogo', () => {
  it('anuncia la carga y bloquea la navegación mientras espera', () => {
    fetchSimulado.mockReturnValue(new Promise<Response>(() => undefined));
    montarCatalogo();
    expect(screen.getByRole('status').textContent).toContain('Cargando productos');
    expect(screen.getByRole('button', { name: 'Anterior' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Siguiente' })).toHaveProperty('disabled', true);
  });

  it('carga productos y deshabilita Siguiente en una última página parcial', async () => {
    fetchSimulado.mockResolvedValueOnce(respuesta(primeraPagina))
      .mockResolvedValueOnce(respuesta(ultimaPagina));
    montarCatalogo();

    await screen.findByRole('heading', { name: 'Producto 20' });
    expect(screen.getAllByRole('article')).toHaveLength(20);
    expect(screen.getByText('Sin stock')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Anterior' })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    await screen.findByRole('heading', { name: 'Último producto' });
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByText('Página 2')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Anterior' })).toHaveProperty('disabled', false);
    expect(fetchSimulado.mock.calls[1]?.[0]).toBe('/api/productos?cooperativaId=1&pagina=2');
  });

  it('maneja una última página completa, el vacío siguiente y el regreso', async () => {
    fetchSimulado.mockResolvedValueOnce(respuesta(primeraPagina))
      .mockResolvedValueOnce(respuesta([]))
      .mockResolvedValueOnce(respuesta(primeraPagina));
    montarCatalogo();
    await screen.findByRole('heading', { name: 'Producto 20' });
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    await screen.findByText('No hay más productos. Volvé a la página anterior.');
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Siguiente' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Anterior' })).toHaveProperty('disabled', false);
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));

    await screen.findByRole('heading', { name: 'Producto 20' });
    expect(screen.getByText('Página 1')).toBeTruthy();
    expect(fetchSimulado.mock.calls[2]?.[0]).toBe('/api/productos?cooperativaId=1&pagina=1');
  });

  it('muestra una cooperativa vacía sin habilitar navegación', async () => {
    fetchSimulado.mockResolvedValueOnce(respuesta([]));
    montarCatalogo();
    await screen.findByText('Esta cooperativa no tiene productos.');
    expect(screen.getByRole('button', { name: 'Anterior' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Siguiente' })).toHaveProperty('disabled', true);
    expect(fetchSimulado.mock.calls[0]?.[0]).toBe('/api/productos?cooperativaId=1&pagina=1');
  });

  it('anuncia el error HTTP del catálogo', async () => {
    fetchSimulado.mockResolvedValueOnce(respuesta({ error: 'Cooperativa no encontrada' }, 404));
    montarCatalogo();
    expect((await screen.findByRole('alert')).textContent).toContain('Cooperativa no encontrada');
    expect(screen.getByRole('button', { name: 'Siguiente' })).toHaveProperty('disabled', true);
  });

  it('permite volver a la página anterior después de un error en la siguiente', async () => {
    fetchSimulado.mockResolvedValueOnce(respuesta(primeraPagina))
      .mockResolvedValueOnce(respuesta({ error: 'Error interno del servidor' }, 500))
      .mockResolvedValueOnce(respuesta(primeraPagina));
    montarCatalogo();
    await screen.findByRole('heading', { name: 'Producto 20' });
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'Anterior' })).toHaveProperty('disabled', false);
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    await screen.findByRole('heading', { name: 'Producto 20' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('al cambiar la cooperativa vuelve a página 1 y reemplaza los productos', async () => {
    fetchSimulado.mockResolvedValueOnce(respuesta(primeraPagina))
      .mockResolvedValueOnce(respuesta(ultimaPagina))
      .mockResolvedValueOnce(respuesta([{ id: 50, nombre: 'Queso de cabra', precio: 1800, stock: 4 }]));
    const { rerender, store } = montarCatalogo();
    await screen.findByRole('heading', { name: 'Producto 20' });
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await screen.findByRole('heading', { name: 'Último producto' });

    rerender(<Provider store={store}><Catalogo cooperativaId={2} /></Provider>);
    await screen.findByRole('heading', { name: 'Queso de cabra' });
    expect(screen.getByText('Página 1')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Último producto' })).toBeNull();
    expect(fetchSimulado.mock.calls[2]?.[0]).toBe('/api/productos?cooperativaId=2&pagina=1');
  });

  it('funciona con el montaje y limpieza de efectos de StrictMode', async () => {
    fetchSimulado.mockImplementation(async () => respuesta(ultimaPagina));
    const store = crearStore();
    render(<StrictMode><Provider store={store}><Catalogo cooperativaId={1} /></Provider></StrictMode>);
    await screen.findByRole('heading', { name: 'Último producto' });
    await waitFor(() => expect(store.getState().catalogo.estado).toBe('listo'));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
