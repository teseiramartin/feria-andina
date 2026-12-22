import { ThemeProvider } from '@mui/material/styles';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { formatearImporteExacto } from '../src/components/common/formatoPrecio';
import { crearStore } from '../src/store';
import { agregarProducto, editarCantidad } from '../src/store/slices/carritoSlice';
import { expirarSesion, guardarSesion } from '../src/store/slices/sesionSlice';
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
const historialVacio = { pedidos: [], siguiente_cursor: null };
const items = [{ id: 1, pedido_id: 12, producto_id: 8, producto_nombre: producto.nombre, cantidad: 1, precio_unitario: 25.50 }];

function sesion(rol: Rol): Sesion {
  return {
    expires_in: 3600,
    usuario: { id: 5, nombre: rol === 'cooperativa' ? 'Artesanas de la Quebrada' : 'Ana López', rol, cooperativa_id: rol === 'cooperativa' ? 1 : null },
  };
}

function respuesta(datos: unknown, status = 200) {
  return Response.json(datos, { status });
}

function montar(ruta: string, rol?: Rol) {
  window.history.replaceState(null, '', ruta);
  const store = crearStore();
  if (rol) store.dispatch(guardarSesion(sesion(rol)));
  render(<Provider store={store}><ThemeProvider theme={temaFeria}><App /></ThemeProvider></Provider>, {
    reactStrictMode: true,
  });
  return store;
}

function simularApi(responder: (ruta: string, metodo: string, solicitud: Request) => Response | Promise<Response>) {
  fetchSimulado.mockImplementation((entrada, opciones) => {
    const solicitud = entrada instanceof Request ? entrada
      : new Request(new URL(String(entrada), window.location.origin), opciones);
    const url = new URL(solicitud.url);
    if (solicitud.method !== 'GET') expect(solicitud.headers.get('X-Feria-CSRF')).toBe('1');
    return Promise.resolve(responder(url.pathname + url.search, solicitud.method, solicitud));
  });
}

function completarIngreso() {
  fireEvent.change(screen.getByLabelText(/correo/i), { target: { value: 'comprador@example.test' } });
  fireEvent.change(screen.getByLabelText(/contraseña/i), { target: { value: 'clave-de-prueba' } });
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
}

function simularCatalogo(rol?: Rol) {
  simularApi((ruta) => {
    if (ruta === '/api/auth/me') return rol ? respuesta(sesion(rol)) : respuesta({}, 401);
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
  it('abre la navegación móvil del rol, cierra con Escape y devuelve el foco', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media, matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }));
    simularCatalogo();
    montar('/', 'cooperativa');
    const boton = screen.getByRole('button', { name: 'Abrir menú' });
    boton.focus();
    fireEvent.click(boton);
    const menu = await screen.findByRole('dialog', { name: 'Menú de Feria Andina' });
    expect(within(menu).getByText('Artesanas de la Quebrada')).toBeDefined();
    expect(within(menu).getByRole('link', { name: 'Ventas' })).toBeDefined();
    expect(within(menu).queryByRole('link', { name: 'Mis pedidos' })).toBeNull();
    fireEvent.keyDown(menu, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(boton);
    fireEvent.click(boton);
    fireEvent.click(await screen.findByRole('link', { name: 'Catálogo' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('recupera el menú del catálogo al recargar sin mostrar Ingresar', async () => {
    simularCatalogo('cooperativa');
    const store = montar('/');
    expect(screen.getByRole('status').textContent).toContain('Verificando');
    expect(screen.queryByText('Ingresar')).toBeNull();
    expect(await screen.findByRole('link', { name: 'Ventas' })).toBeDefined();
    expect(screen.getByText('Artesanas de la Quebrada')).toBeDefined();
    const consultas = fetchSimulado.mock.calls.filter(([url]) => url === '/api/auth/me');
    expect(consultas).toHaveLength(1);
    expect(store.getState().sesion.actual).not.toHaveProperty('token');
    expect(screen.queryByText('Ingresar')).toBeNull();
  });

  it('reintenta la verificación tras un fallo y conserva la ruta privada sin pedir login', async () => {
    let intentos = 0;
    simularApi((ruta) => {
      if (ruta === '/api/auth/me') return ++intentos === 1 ? respuesta({}, 503) : respuesta(sesion('consumidor'));
      if (ruta === '/api/pedidos?limite=10') return respuesta(historialVacio);
      throw Error(ruta);
    });
    montar('/mis-pedidos');
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText(/Tus pedidos aparecerán/)).toBeDefined();
    expect(intentos).toBe(2);
    expect(window.location.pathname).toBe('/mis-pedidos');
    expect(screen.queryByText('Ingresar')).toBeNull();
  });

  it('protege rutas, muestra credenciales incorrectas y usa la cookie después del login', async () => {
    let ingresos = 0;
    simularApi((ruta, metodo, solicitud) => {
      if (ruta === '/api/auth/me') return respuesta({}, 401);
      if (ruta === '/api/auth/logout' && metodo === 'POST') return new Response(null, { status: 204 });
      if (ruta.endsWith('/auth/login') && metodo === 'POST') {
        expect(solicitud.headers.has('authorization')).toBe(false);
        ++ingresos;
        return ingresos === 1 ? respuesta({ error: { mensaje: 'Correo o contraseña inválidos' } }, 401)
          : respuesta(sesion('consumidor'));
      }
      if (ruta === '/api/pedidos?limite=10') {
        expect(solicitud.headers.has('authorization')).toBe(false);
        expect(solicitud.credentials).toBe('same-origin');
        return respuesta(historialVacio);
      }
      if (ruta === '/api/cooperativas') return respuesta([]);
      throw Error(`Ruta inesperada: ${ruta}`);
    });
    const store = montar('/cooperativa/productos');
    expect(await screen.findByRole('heading', { name: 'Ingresar' })).toBeDefined();
    expect(fetchSimulado).toHaveBeenCalledTimes(1);
    completarIngreso();
    expect(await screen.findByText('Correo o contraseña inválidos')).toBeDefined();
    completarIngreso();
    expect(await screen.findByRole('heading', { name: 'Mis pedidos' })).toBeDefined();
    expect(await screen.findByText(/Tus pedidos aparecerán/)).toBeDefined();
    expect(window.location.pathname).toBe('/mis-pedidos');
    expect(screen.queryByRole('link', { name: 'Ventas' })).toBeNull();
    expect(screen.getByText('Ana López')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await waitFor(() => expect(store.getState().sesion.actual).toBeNull());
    expect(screen.queryByText('Ana López')).toBeNull();
    expect(window.location.pathname).toBe('/');
  });

  it('avisa si el servidor no pudo cerrar la sesión y permite reintentar', async () => {
    simularApi((ruta) => ruta === '/api/auth/logout' ? respuesta({}, 503) : respuesta(historialVacio));
    const store = montar('/mis-pedidos', 'consumidor');
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(await screen.findByText(/No se pudo cerrar la sesión/)).toBeDefined();
    expect(store.getState().sesion.actual?.usuario.rol).toBe('consumidor');
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toHaveProperty('disabled', false);
  });

  it('cierra una sesión rechazada con 401 y conserva el destino privado al pedir ingreso', async () => {
    simularApi(() => respuesta({ error: { codigo: 'NO_AUTENTICADO' } }, 401));
    const store = montar('/cooperativa/ventas', 'cooperativa');
    expect(await screen.findByText(/Tu sesión venció/)).toBeDefined();
    expect(store.getState().sesion.actual).toBeNull();
    expect(screen.queryByText('Artesanas de la Quebrada')).toBeNull();
    expect(window.location.pathname).toBe('/cooperativa/ventas');
  });

  it('separa el pedido de una sesión vencida del siguiente comprador', () => {
    const store = crearStore();
    store.dispatch(guardarSesion(sesion('consumidor')));
    store.dispatch(agregarProducto({ cooperativa, producto }));
    store.dispatch(expirarSesion());
    expect(store.getState().carrito.lineas).toHaveLength(0);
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

    const portada = screen.getByRole('region', { name: 'La feria de las cooperativas' });
    expect(portada.textContent).toContain('Sabores regionales · Producción local · Comercio directo');
    expect(screen.queryByRole('link', { name: 'Ver productos' })).toBeNull();
    expect(await screen.findByText('Stock disponible: 2')).toBeDefined();
    expect(screen.getByText('Sin stock')).toBeDefined();
    expect(screen.queryByRole('button', { name: /Agregar .* al pedido/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Carrito/ })).toBeNull();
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

  it('integra el carrito sin tapar las tarjetas y cuenta unidades en escritorio', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media, matches: media.includes('min-width'), addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }));
    simularCatalogo();
    montar('/', 'consumidor');
    const agregar = await screen.findByRole('button', { name: 'Agregar Maíz morado al pedido' });
    fireEvent.click(screen.getByRole('button', { name: 'Carrito, 0 unidades' }));
    expect(screen.queryByRole('complementary')).toBeNull();
    agregar.focus();
    fireEvent.click(agregar);
    const panel = within(screen.getByRole('complementary', { name: 'Tu pedido' }));
    expect(await panel.findByText('Confirmar pedido')).toBeDefined();
    expect(panel.queryByText('Seguir explorando')).toBeNull();
    expect(document.activeElement).toBe(agregar);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(agregar);
    expect(screen.getByRole('button', { name: 'Carrito, 2 unidades' })).toBeDefined();
    expect(panel.getByText(/Total estimado.*51,00/)).toBeDefined();
    fireEvent.click(panel.getByRole('button', { name: /Reducir cantidad/ }));
    expect(screen.getByRole('button', { name: 'Carrito, 1 unidad' })).toBeDefined();
    fireEvent.click(panel.getByRole('button', { name: /Quitar Maíz/ }));
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryByText('Agregá un producto desde el catálogo.')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Carrito, 0 unidades' }));
  });

  it('reabre el lateral al agregar después de cerrarlo y conserva el acceso por teclado', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media, matches: media.includes('min-width'), addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }));
    simularCatalogo();
    montar('/', 'consumidor');
    const agregar = await screen.findByRole('button', { name: /Agregar Maíz/ });
    fireEvent.click(agregar);
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar pedido' }));
    expect(screen.queryByRole('complementary')).toBeNull();
    fireEvent.click(agregar);
    expect(screen.getByText(/Total estimado.*51,00/)).toBeDefined();
    const carrito = screen.getByRole('button', { name: 'Carrito, 2 unidades' });
    fireEvent.click(carrito);
    carrito.focus();
    fireEvent.click(carrito);
    const titulo = screen.getByRole('heading', { name: 'Tu pedido' });
    expect(document.activeElement).toBe(titulo);
    fireEvent.keyDown(titulo, { key: 'Escape' });
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(document.activeElement).toBe(carrito);
  });

  it('en móvil permite seguir agregando sin abrir el detalle hasta tocar el carrito', async () => {
    simularCatalogo();
    montar('/', 'consumidor');
    const agregar = await screen.findByRole('button', { name: /Agregar Maíz/ });
    fireEvent.click(agregar);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Carrito, 1 unidad' })).toBeDefined();
    fireEvent.click(agregar);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Carrito, 2 unidades' }));
    const panel = await screen.findByRole('dialog', { name: 'Tu pedido' });
    expect(within(panel).getByText(/Total estimado.*51,00/)).toBeDefined();
    expect(within(panel).queryByText('Seguir explorando')).toBeNull();
    fireEvent.click(within(panel).getByRole('button', { name: /Quitar Maíz/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Agregá un producto desde el catálogo.')).toBeNull();
  });

  it('en Mis pedidos conserva el carrito vacío y el enlace de vuelta al catálogo', async () => {
    simularApi((ruta) => ruta === '/api/pedidos?limite=10' ? respuesta(historialVacio) : respuesta([]));
    const store = montar('/mis-pedidos', 'consumidor');
    act(() => { store.dispatch(agregarProducto({ cooperativa, producto })); });
    fireEvent.click(screen.getByRole('button', { name: 'Carrito, 1 unidad' }));
    const panel = within(await screen.findByRole('dialog', { name: 'Tu pedido' }));
    expect(panel.queryByText('Seguir explorando')).toBeNull();
    expect(panel.getByRole('button', { name: 'Confirmar pedido' })).toBeDefined();
    fireEvent.click(panel.getByRole('button', { name: /Quitar Maíz/ }));
    expect(panel.getByText('Agregá un producto desde el catálogo.')).toBeDefined();
    fireEvent.click(panel.getByRole('button', { name: 'Volver al catálogo' }));
    expect(window.location.pathname).toBe('/');
  });

  it('respeta la cooperativa elegida durante la confirmación y permite iniciar otro pedido en el lateral', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media, matches: media.includes('min-width'), addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }));
    let confirmar!: (respuesta: Response) => void;
    const pendiente = new Promise<Response>((resolver) => { confirmar = resolver; });
    simularApi((ruta) => {
      if (ruta === '/api/cooperativas') return respuesta([cooperativa, otraCooperativa]);
      if (ruta === '/api/productos?cooperativaId=1&pagina=1') return respuesta([producto]);
      if (ruta === '/api/productos?cooperativaId=2&pagina=1') return respuesta([productoOtraCooperativa]);
      if (ruta === '/api/pedidos') return respuesta({ ...resumen, estado: 'pendiente', items }, 201);
      if (ruta === '/api/pedidos/12/confirmacion') return pendiente;
      throw Error(ruta);
    });
    montar('/', 'consumidor');
    fireEvent.click(await screen.findByRole('button', { name: /Agregar Maíz/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
    fireEvent.change(screen.getByLabelText('Cooperativa'), { target: { value: String(otraCooperativa.id) } });
    expect(await screen.findByRole('button', { name: /Agregar Sal/ })).toHaveProperty('disabled', true);
    confirmar(respuesta({ ...resumen, items }));
    expect(await screen.findByRole('heading', { name: 'Pedido confirmado' })).toBeDefined();
    fireEvent.click(await screen.findByRole('button', { name: /Agregar Sal/ }));
    expect(screen.getByRole('button', { name: /Quitar Sal/ })).toBeDefined();
    expect(screen.queryByRole('heading', { name: 'Pedido confirmado' })).toBeNull();
  });

  it('conserva las líneas al ir al ingreso y reabre el panel al volver como comprador', async () => {
    simularApi((ruta) => {
      if (ruta === '/api/auth/me') return respuesta({}, 401);
      if (ruta === '/api/auth/login') return respuesta(sesion('consumidor'));
      if (ruta === '/api/cooperativas') return respuesta([cooperativa]);
      if (ruta.startsWith('/api/productos?')) return respuesta([producto]);
      throw Error(ruta);
    });
    montar('/');
    fireEvent.click(await screen.findByRole('button', { name: /Agregar Maíz/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Carrito, 1 unidad' }));
    fireEvent.click(await screen.findByRole('link', { name: 'Ingresar para confirmar' }));
    completarIngreso();
    const panel = await screen.findByRole('dialog', { name: 'Tu pedido' });
    expect(within(panel).getByRole('button', { name: 'Confirmar pedido' })).toBeDefined();
    fireEvent.keyDown(panel, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('button', { name: 'Carrito, 1 unidad' })).toBeDefined();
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
    fireEvent.click(screen.getByRole('button', { name: 'Carrito, 1 unidad' }));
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

  it('muestra solo la transición válida y conserva la precisión de los importes en ventas', async () => {
    let pedido = { ...resumen, cooperativa_nombre: cooperativa.nombre, items };
    const otroRecibido = { ...resumen, id: 11, cooperativa_nombre: cooperativa.nombre };
    simularApi(async (ruta, metodo, solicitud) => {
      if (ruta === '/api/pedidos?limite=10') {
        return respuesta({ pedidos: [pedido, otroRecibido], siguiente_cursor: null });
      }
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
      throw Error(`Ruta inesperada: ${ruta}`);
    });
    montar('/cooperativa/pedidos', 'cooperativa');
    const verPedido = await screen.findByRole('button', { name: 'Ver detalle del pedido #12', expanded: false });
    const tarjeta = within(verPedido.closest('li')!);
    expect(tarjeta.getByRole('heading', { name: cooperativa.nombre })).toBeDefined();
    expect(tarjeta.getByText(/Pedido #12/).querySelector('time')?.dateTime).toBe(fecha);
    expect(tarjeta.getByText('Recibido')).toBeDefined();
    expect(tarjeta.getByText(/25,50/)).toBeDefined();
    fireEvent.click(verPedido);
    expect(await tarjeta.findByText('Maíz morado')).toBeDefined();
    expect(tarjeta.getByText(/Cantidad 1 .*25,50 por unidad/)).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Marcar entregado' })).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar preparado' }));
    const entregar = await screen.findByRole('button', { name: 'Marcar entregado' });
    await waitFor(() => expect(entregar).toHaveProperty('disabled', false));
    fireEvent.click(entregar);
    expect(await tarjeta.findByText('Entregado')).toBeDefined();
    expect(tarjeta.queryByRole('button', { name: /marcar/i })).toBeNull();
    fireEvent.click(tarjeta.getByRole('button', { name: 'Ocultar detalle del pedido #12', expanded: true }));
    expect(tarjeta.queryByText('Maíz morado')).toBeNull();
    expect(screen.getAllByText(/^Pedido #/)[0]?.textContent).toContain('Pedido #12');
    fireEvent.click(await screen.findByRole('link', { name: 'Ventas' }));
    expect(await screen.findByText('Maíz morado')).toBeDefined();
    expect(screen.getByRole('cell', { name: /9\.007\.199\.254\.740\.993,01/ })).toBeDefined();
    expect(formatearImporteExacto('9007199254740993.01')).toContain('9.007.199.254.740.993,01');
  });

  it('filtra por mes de entrega de otro año y permite volver a todos los meses', async () => {
    const anioAnterior = new Date().getFullYear() - 1;
    simularApi((ruta) => {
      if (ruta === '/api/cooperativa/ventas') return respuesta([
        { mes: '2026-12', producto_id: 8, producto: 'Maíz morado', unidades: '3', importe: '75.00' },
      ]);
      if (ruta === `/api/cooperativa/ventas?mes=${anioAnterior}-11`) return respuesta([]);
      throw Error(`Ruta inesperada: ${ruta}`);
    });
    montar('/cooperativa/ventas', 'cooperativa');
    expect(await screen.findByText('Maíz morado')).toBeDefined();
    const filtro = screen.getByRole('button', { name: 'Mes de entrega Todos los meses' });
    fireEvent.click(filtro);
    fireEvent.click(screen.getByRole('button', { name: 'Año anterior' }));
    fireEvent.click(screen.getByRole('button', { name: `Noviembre de ${anioAnterior}` }));
    expect(await screen.findByText('No hay ventas entregadas para ese mes.')).toBeDefined();
    expect(filtro.textContent).toContain(`noviembre de ${anioAnterior}`);
    fireEvent.click(filtro);
    fireEvent.click(screen.getByRole('button', { name: 'Todos los meses' }));
    expect(await screen.findByText('Maíz morado')).toBeDefined();
    expect(filtro.textContent).toContain('Todos los meses');
  });
});
