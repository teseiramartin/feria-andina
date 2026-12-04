import { describe, expect, it, vi } from 'vitest';
import reducer, { cargarProductos } from '../src/store/slices/catalogoSlice';
import { crearStore } from '../src/store';

const consulta = { cooperativaId: 1, pagina: 1 };
const productos = [{ id: 1, nombre: 'Poncho', precio: 1500, stock: 0 }];

describe('slice catalogo', () => {
  it('maneja carga y éxito conservando datos de la consulta', () => {
    const pendiente = reducer(undefined, cargarProductos.pending('actual', consulta));
    expect(pendiente.estado).toBe('cargando');
    expect(pendiente.consulta).toEqual(consulta);
    const listo = reducer(pendiente, cargarProductos.fulfilled(productos, 'actual', consulta));
    expect(listo.estado).toBe('listo');
    expect(listo.productos).toEqual(productos);
    expect(listo.error).toBeNull();
  });

  it('maneja el error y elimina productos de consultas previas al iniciar otra', () => {
    const pendiente = reducer(undefined, cargarProductos.pending('actual', consulta));
    const error = reducer(pendiente, cargarProductos.rejected(null, 'actual', consulta, 'Error del catálogo'));
    expect(error.estado).toBe('error');
    expect(error.error).toBe('Error del catálogo');
    const listo = reducer(pendiente, cargarProductos.fulfilled(productos, 'actual', consulta));
    const siguiente = reducer(listo, cargarProductos.pending('nueva', { ...consulta, pagina: 2 }));
    expect(siguiente.productos).toEqual([]);
  });

  it('ignora resultados y errores de una solicitud anterior', () => {
    const inicial = reducer(undefined, cargarProductos.pending('anterior', consulta));
    const actual = reducer(inicial, cargarProductos.pending('actual', { ...consulta, cooperativaId: 2 }));
    expect(reducer(actual, cargarProductos.fulfilled(productos, 'anterior', consulta))).toEqual(actual);
    expect(reducer(actual, cargarProductos.rejected(null, 'anterior', consulta, 'Error anterior'))).toEqual(actual);
  });

  it('el thunk convierte un error de red en estado de error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Sin conexión')));
    const store = crearStore();
    await store.dispatch(cargarProductos(consulta));
    expect(store.getState().catalogo.estado).toBe('error');
    expect(store.getState().catalogo.error).toBe('Sin conexión');
  });
});
