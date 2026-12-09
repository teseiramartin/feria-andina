import { ThemeProvider } from '@mui/material/styles';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { formatearImporteExacto } from '../src/components/common/formatoPrecio';
import { crearStore } from '../src/store';
import { agregarProducto, editarCantidad } from '../src/store/slices/carritoSlice';
import { guardarSesion } from '../src/store/slices/sesionSlice';
import { temaFeria } from '../src/theme/feria';
import { MAXIMO_PRODUCTOS_PEDIDO } from '../src/types/pedido';
import type { Rol, Sesion } from '../src/types/sesion';

const fetchSimulado = vi.fn<typeof fetch>();
const cooperativa = { id: 1, nombre: 'Cooperativa de la Quebrada' };
const otraCooperativa = { id: 2, nombre: 'Productores de la Puna' };
const producto = { id: 8, nombre: 'Maíz morado', precio: 25.50, stock: 2 };
const productoAgotado = { id: 9, nombre: 'Comino regional', precio: 12, stock: 0 };
const productoOtraCooperativa = { id: 10, nombre: 'Sal de la Puna', precio: 30, stock: 5 };
const fecha = '2026-12-04T21:00:00.000Z';
const resumen = {
  id: 12, consumidor_id: 5, cooperativa_id: 1, estado: 'recibido',
  total: 25.50, fecha_creacion: fecha, fecha_actualizacion: fecha, fecha_entrega: null,
};
const items = [{ id: 1, pedido_id: 12, producto_id: 8, cantidad: 1, precio_unitario: 25.50 }];

function sesion(rol: Rol): Sesion {
  return {
    token: `jwt-test-${rol}`, expires_in: 3600,
    usuario: { id: 5, rol, cooperativa_id: rol === 'cooperativa' ? 1 : null },
  };
}

function respuesta(datos: unknown, status = 200) {
  return Response.json(datos, { status });
}

function montar(ruta: string, rol?: Rol) {
  window.history.replaceState(null, '', ruta);
  const store = crearStore();
  if (rol) store.dispatch(guardarSesion(sesion(rol)));
  render(<Provider store={store}><ThemeProvider theme={temaFeria}><App /></ThemeProvider></Provider>);
  return store;
}

function simularApi(responder: (ruta: string, metodo: string, solicitud: Request) => Response | Promise<Response>) {
  fetchSimulado.mockImplementation((entrada, opciones) => {
    const solicitud = entrada instanceof Request ? entrada
      : new Request(new URL(String(entrada), window.location.origin), opciones);
    const url = new URL(solicitud.url);
    return Promise.resolve(responder(url.pathname + url.search, solicitud.method, solicitud));
  });
}

function completarIngreso() {
  fireEvent.change(screen.getByLabelText(/correo/i), { target: { value: 'comprador@example.test' } });
  fireEvent.change(screen.getByLabelText(/contraseña/i), { target: { value: 'clave-de-prueba' } });
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
}

function simularCatalogo() {
  simularApi((ruta) => {
    if (ruta === '/api/cooperativas') return respuesta([cooperativa, otraCooperativa]);
    if (ruta === '/api/productos?cooperativaId=1&pagina=1') return respuesta([producto, productoAgotado]);
    if (ruta === '/api/productos?cooperativaId=2&pagina=1') return respuesta([productoOtraCooperativa]);
    throw Error(`Ruta inesperada: ${ruta}`);
  });
}

beforeEach(() => {
  fetchSimulado.mockReset();
  vi.stubGlobal('fetch', fetchSimulado);
});

describe('frontend del MVP con respuestas HTTP controladas', () => {
  it('protege rutas, muestra credenciales incorrectas y usa el token solo después del login', async () => {
    let ingresos = 0;
    simularApi((ruta, metodo, solicitud) => {
      if (ruta.endsWith('/auth/login') && metodo === 'POST') {
        expect(solicitud.headers.has('authorization')).toBe(false);
        ++ingresos;
        return ingresos === 1 ? respuesta({ error: { mensaje: 'Correo o contraseña inválidos' } }, 401)
          : respuesta(sesion('consumidor'));
      }
      if (ruta === '/api/pedidos') {
        expect(solicitud.headers.get('authorization')).toBe('Bearer jwt-test-consumidor');
        return respuesta([]);
      }
      if (ruta === '/api/cooperativas') return respuesta([]);
      throw Error(`Ruta inesperada: ${ruta}`);
    });
    const store = montar('/cooperativa/productos');
    expect(screen.getByRole('heading', { name: 'Ingresar' })).toBeDefined();
    expect(fetchSimulado).not.toHaveBeenCalled();
    completarIngreso();
    expect(await screen.findByText('Correo o contraseña inválidos')).toBeDefined();
    completarIngreso();
    expect(await screen.findByRole('heading', { name: 'Mis pedidos' })).toBeDefined();
    expect(await screen.findByText(/Tus pedidos aparecerán/)).toBeDefined();
    expect(window.location.pathname).toBe('/mis-pedidos');
    expect(screen.queryByRole('link', { name: 'Ventas' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(store.getState().sesion.actual).toBeNull();
    expect(window.location.pathname).toBe('/');
  });

  it('cierra una sesión rechazada con 401 y conserva el destino privado al pedir ingreso', async () => {
    simularApi(() => respuesta({ error: { codigo: 'NO_AUTENTICADO' } }, 401));
    const store = montar('/cooperativa/ventas', 'cooperativa');
    expect(await screen.findByText(/Tu sesión venció/)).toBeDefined();
    expect(store.getState().sesion.actual).toBeNull();
    expect(window.location.pathname).toBe('/cooperativa/ventas');
  });

  it('acepta un carrito de una sola cooperativa y respeta el tope de stock', () => {
    const store = crearStore();
    store.dispatch(agregarProducto({ cooperativa, producto }));
    store.dispatch(agregarProducto({ cooperativa, producto }));
    store.dispatch(agregarProducto({ cooperativa, producto }));
    store.dispatch(agregarProducto({ cooperativa: otraCooperativa, producto: { ...producto, id: 9 } }));
    store.dispatch(editarCantidad({ productoId: producto.id, cantidad: 3 }));
    expect(store.getState().carrito).toMatchObject({
      cooperativa, lineas: [{ cantidad: 2, producto }],
    });
  });

  it.each([undefined, 'consumidor'] as const)(
    'muestra la acción deshabilitada para un agotado con rol %s y conserva el tope de stock',
    async (rol) => {
      simularCatalogo();
      const store = montar('/', rol);
      const disponible = await screen.findByRole('button', { name: 'Agregar Maíz morado al pedido' });
      const agotado = screen.getByRole('button', { name: 'Agregar Comino regional al pedido' });

      expect(disponible).toHaveProperty('disabled', false);
      expect(agotado).toHaveProperty('disabled', true);
      fireEvent.click(agotado);
      expect(store.getState().carrito.lineas).toHaveLength(0);

      fireEvent.click(disponible);
      fireEvent.click(disponible);
      expect(disponible).toHaveProperty('disabled', true);
      expect(store.getState().carrito.lineas).toMatchObject([{ producto, cantidad: producto.stock }]);
    },
  );

  it('mantiene las tarjetas del catálogo sin botones de pedido para la cooperativa', async () => {
    simularCatalogo();
    montar('/', 'cooperativa');

    expect(await screen.findByText('Stock disponible: 2')).toBeDefined();
    expect(screen.getByText('Sin stock')).toBeDefined();
    expect(screen.queryByRole('button', { name: /Agregar .* al pedido/ })).toBeNull();
  });

  it('deshabilita la acción en otra cooperativa mientras hay un pedido en curso', async () => {
    simularCatalogo();
    montar('/');
    fireEvent.click(await screen.findByRole('button', { name: 'Agregar Maíz morado al pedido' }));
    fireEvent.change(screen.getByLabelText('Cooperativa'), { target: { value: String(otraCooperativa.id) } });

    const boton = await screen.findByRole('button', { name: 'Agregar Sal de la Puna al pedido' });
    expect(boton).toHaveProperty('disabled', true);
  });

  it('deshabilita agregar un producto nuevo al alcanzar el máximo de productos distintos', async () => {
    simularCatalogo();
    const store = montar('/');
    act(() => {
      for (let indice = 0; indice < MAXIMO_PRODUCTOS_PEDIDO; indice += 1) {
        store.dispatch(agregarProducto({
          cooperativa, producto: { ...producto, id: 1000 + indice },
        }));
      }
    });

    const boton = await screen.findByRole('button', { name: 'Agregar Maíz morado al pedido' });
    expect(boton).toHaveProperty('disabled', true);
  });

  it('reintenta la confirmación sobre el mismo borrador y refresca el catálogo', async () => {
    const llamadas: string[] = [];
    let confirmaciones = 0;
    let stock = 2;
    simularApi(async (ruta, metodo, solicitud) => {
      llamadas.push(`${metodo} ${ruta}`);
      if (ruta === '/api/cooperativas') return respuesta([cooperativa]);
      if (ruta.startsWith('/api/productos?')) return respuesta([{ ...producto, stock }]);
      if (ruta === '/api/pedidos' && metodo === 'POST') {
        expect(await solicitud.json()).toEqual({ cooperativa_id: 1, items: [{ producto_id: 8, cantidad: 1 }] });
        return respuesta({ ...resumen, estado: 'pendiente', items }, 201);
      }
      if (ruta === '/api/pedidos/12/confirmacion') {
        ++confirmaciones;
        if (confirmaciones === 1) return respuesta({ error: { codigo: 'STOCK_INSUFICIENTE' } }, 409);
        stock = 1;
        throw new TypeError('Se perdió la respuesta de la confirmación');
      }
      if (ruta === '/api/pedidos/12') return respuesta({ ...resumen, items });
      throw Error(`Ruta inesperada: ${ruta}`);
    });
    const store = montar('/', 'consumidor');
    fireEvent.click(await screen.findByRole('button', { name: 'Agregar Maíz morado al pedido' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver pedido (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    expect(await screen.findByText(/El stock cambió/)).toBeDefined();
    expect(store.getState().carrito.borrador?.id).toBe(12);
    const boton = screen.getByRole('button', { name: 'Confirmar pedido' });
    fireEvent.click(boton);
    fireEvent.click(boton);
    expect(await screen.findByRole('heading', { name: 'Pedido confirmado' })).toBeDefined();
    expect(llamadas.filter((llamada) => llamada === 'POST /api/pedidos')).toHaveLength(1);
    expect(llamadas).toContain('GET /api/pedidos/12');
    expect(confirmaciones).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Volver al catálogo' }));
    expect(await screen.findByText('Stock disponible: 1')).toBeDefined();
  });

  it('usa stockEsperado y requiere aceptar el valor actualizado ante un 409', async () => {
    const ediciones: unknown[] = [];
    let actual = { ...producto, activo: true };
    simularApi(async (ruta, metodo, solicitud) => {
      if (ruta === '/api/cooperativa/productos') return respuesta([actual]);
      if (ruta === '/api/cooperativa/productos/8' && metodo === 'PUT') {
        ediciones.push(await solicitud.json());
        actual = { ...actual, stock: 1 };
        if (ediciones.length === 1) return respuesta({ error: { codigo: 'STOCK_MODIFICADO', mensaje: 'El stock cambió' } }, 409);
        return respuesta(actual);
      }
      throw Error(`Ruta inesperada: ${ruta}`);
    });
    montar('/cooperativa/productos', 'cooperativa');
    fireEvent.click(await screen.findByRole('button', { name: 'Editar Maíz morado' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    const aceptar = await screen.findByRole('button', { name: 'Usar stock actual (1)' });
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toHaveProperty('disabled', true);
    fireEvent.click(aceptar);
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('Cambios guardados.')).toBeDefined();
    expect(ediciones).toEqual([
      { nombre: 'Maíz morado', precio: 25.5, stock: 2, stockEsperado: 2 },
      { nombre: 'Maíz morado', precio: 25.5, stock: 1, stockEsperado: 1 },
    ]);
  });

  it('muestra solo la transición válida y aplica el filtro de ventas sin perder precisión', async () => {
    let pedido = { ...resumen, items };
    simularApi(async (ruta, metodo, solicitud) => {
      if (ruta === '/api/pedidos') return respuesta([pedido]);
      if (ruta === '/api/pedidos/12') return respuesta(pedido);
      if (ruta === '/api/cooperativa/productos') return respuesta([{ ...producto, activo: true }]);
      if (ruta === '/api/pedidos/12/estado' && metodo === 'PATCH') {
        const cambio = await solicitud.json() as { estado: string };
        pedido = { ...pedido, estado: cambio.estado };
        return respuesta(pedido);
      }
      if (ruta === '/api/cooperativa/ventas') return respuesta([
        { mes: '2026-12', producto_id: 8, producto: 'Maíz morado', unidades: '1200', importe: '9007199254740993.01' },
      ]);
      if (ruta === '/api/cooperativa/ventas?mes=2026-11') return respuesta([]);
      throw Error(`Ruta inesperada: ${ruta}`);
    });
    montar('/cooperativa/pedidos', 'cooperativa');
    fireEvent.click(await screen.findByRole('button', { name: 'Ver pedido #12' }));
    expect(screen.queryByRole('button', { name: 'Marcar entregado' })).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar preparado' }));
    const entregar = await screen.findByRole('button', { name: 'Marcar entregado' });
    await waitFor(() => expect(entregar).toHaveProperty('disabled', false));
    fireEvent.click(entregar);
    const dialogo = screen.getByRole('dialog');
    expect(await within(dialogo).findByText('Entregado')).toBeDefined();
    expect(within(dialogo).queryByRole('button', { name: /marcar/i })).toBeNull();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Ventas' }));
    expect(await screen.findByText('Maíz morado')).toBeDefined();
    expect(screen.getByRole('cell', { name: /9\.007\.199\.254\.740\.993,01/ })).toBeDefined();
    expect(formatearImporteExacto('9007199254740993.01')).toContain('9.007.199.254.740.993,01');
    fireEvent.change(screen.getByLabelText('Mes de entrega'), { target: { value: '2026-11' } });
    expect(await screen.findByText('No hay ventas entregadas para ese mes.')).toBeDefined();
  });
});
