import { ThemeProvider } from '@mui/material/styles';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { Dashboard } from '../src/pages/Dashboard';
import { crearStore } from '../src/store';
import { guardarSesion } from '../src/store/slices/sesionSlice';
import { temaFeria } from '../src/theme/feria';
import type { PedidoAdministracion, ProductoAdministracion } from '../src/types/administracion';
import type { Rol, Sesion } from '../src/types/sesion';

const cooperativas = [
  { id: 1, nombre: 'Quebrada', activa: true },
  { id: 2, nombre: 'Puna', activa: true },
  { id: 3, nombre: 'Valles', activa: false },
];
const productos: ProductoAdministracion[] = [
  { id: 1, nombre: 'Pimentón', cooperativa_id: 1, cooperativa_nombre: 'Quebrada', stock: 0 },
  { id: 2, nombre: 'Quinua', cooperativa_id: 2, cooperativa_nombre: 'Puna', stock: 12 },
];
const pedidos: PedidoAdministracion[] = [
  { id: 45, cooperativa_id: 1, cooperativa_nombre: 'Quebrada', fecha_creacion: '2026-10-11T18:20:00Z',
    estado: 'entregado', total: 15700.25 },
  { id: 78, cooperativa_id: 2, cooperativa_nombre: 'Puna', fecha_creacion: '2026-10-12T20:10:00Z',
    estado: 'pendiente', total: 3500 },
];

function sesion(rol: Rol): Sesion {
  return { usuario: { id: 7, nombre: 'Teresa', rol, cooperativa_id: rol === 'cooperativa' ? 2 : null }, expires_in: 3600 };
}

function respuesta(url: URL) {
  const filtro = Number(url.searchParams.get('cooperativaId'));
  const incluye = (fila: { cooperativa_id: number }) => !filtro || fila.cooperativa_id === filtro;
  if (url.pathname === '/api/auth/me') return Response.json(sesion('administrador'));
  if (url.pathname === '/api/admin/productos') return Response.json(productos.filter(incluye));
  if (url.pathname === '/api/admin/pedidos') return Response.json(pedidos.filter(incluye));
  if (url.pathname === '/api/admin/resumen') {
    const primera = Number(!filtro || filtro === 1);
    const segunda = Number(!filtro || filtro === 2);
    return Response.json({
      cooperativas, disponibles: segunda, agotados: primera,
      pedidos: { pendiente: segunda, recibido: 0, preparado: 0, entregado: primera, cancelado: 0 },
    });
  }
  throw Error('Solicitud inesperada ' + url.pathname);
}

function montar(rol?: Rol, responder: (url: URL) => Response | Promise<Response> = respuesta, soloPanel = false) {
  const store = crearStore();
  if (rol) store.dispatch(guardarSesion(sesion(rol)));
  window.history.replaceState(null, '', '/admin/dashboard');
  const solicitudes: string[] = [];
  vi.stubGlobal('fetch', async (entrada: RequestInfo | URL, opciones?: RequestInit) => {
    const req = entrada instanceof Request ? entrada : new Request(new URL(String(entrada), window.location.origin), opciones);
    const url = new URL(req.url);
    solicitudes.push(req.method + ' ' + url.pathname + url.search);
    return responder(url);
  });
  render(<Provider store={store}><ThemeProvider theme={temaFeria}>
    {soloPanel ? <Dashboard /> : <App />}
  </ThemeProvider></Provider>, { reactStrictMode: true });
  return { solicitudes, store };
}

describe('Dashboard de administración', () => {
  it.each(['consumidor', 'cooperativa'] as const)('bloquea la URL directa para %s sin consultar el panel', (rol) => {
    const { solicitudes } = montar(rol);
    expect(screen.getByRole('heading', { name: 'Página reservada' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Dashboard' })).toBeNull();
    expect(solicitudes).toHaveLength(0);
  });

  it('recupera la sesión de administrador y muestra las dos cooperativas sin acciones de edición', async () => {
    const { solicitudes } = montar();
    expect(await screen.findByRole('link', { name: 'Dashboard' })).toHaveProperty('pathname', '/admin/dashboard');
    const tabla = await screen.findByRole('table', { name: 'Pedidos' }, { timeout: 4000 });
    expect(within(tabla).getByText('#45')).toBeDefined();
    expect(within(tabla).getByText(/15\.700,25/)).toBeDefined();
    expect(within(tabla).getByText('Pendiente')).toBeDefined();
    expect(within(tabla).getByText('Puna')).toBeDefined();
    expect(await screen.findByText('Quinua')).toBeDefined();
    expect(screen.getByText('Pimentón')).toBeDefined();
    expect(await screen.findByRole('option', { name: 'Valles (inactiva)' })).toBeDefined();
    expect(screen.queryByRole('button', { name: /editar|confirmar|marcar|carrito/i })).toBeNull();
    expect(solicitudes.every((ruta) => ruta.startsWith('GET '))).toBe(true);
  });

  it('aplica un filtro a las tres consultas y descarta respuestas tardías de otro filtro', async () => {
    let liberar!: () => void;
    const espera = new Promise<void>((resolver) => { liberar = resolver; });
    const { solicitudes } = montar('administrador', async (url) => {
      if (url.searchParams.get('cooperativaId') === '1') await espera;
      return respuesta(url);
    }, true);
    await screen.findByText('Pimentón');
    await screen.findByText('#45');
    await screen.findByRole('option', { name: 'Puna' });
    const filtro = screen.getByRole('combobox', { name: 'Cooperativa' });
    fireEvent.change(filtro, { target: { value: '1' } });
    await waitFor(() => expect(solicitudes.filter((ruta) => ruta.endsWith('?cooperativaId=1'))).toHaveLength(3));
    expect(screen.queryByText('Quinua')).toBeNull();
    expect(screen.queryByText('#78')).toBeNull();
    expect(screen.queryByText('Productos disponibles')).toBeNull();

    fireEvent.change(filtro, { target: { value: '2' } });
    await screen.findByText('Quinua');
    await screen.findByText('#78');
    await screen.findByText('Productos agotados');
    await act(async () => { liberar(); });
    expect(filtro).toHaveProperty('value', '2');
    expect(screen.getByText('Productos agotados').nextElementSibling?.textContent).toBe('0');
    expect(screen.getByText('Productos disponibles').nextElementSibling?.textContent).toBe('1');
    expect(screen.getByText('Entregados').nextElementSibling?.textContent).toBe('0');
    expect(screen.getByText('Pendientes').nextElementSibling?.textContent).toBe('1');
    expect(screen.queryByText('Pimentón')).toBeNull();
    expect(screen.queryByText('#45')).toBeNull();
    expect(solicitudes).toEqual(expect.arrayContaining(['resumen', 'productos', 'pedidos']
      .map((ruta) => 'GET /api/admin/' + ruta + '?cooperativaId=2')));

    fireEvent.change(filtro, { target: { value: '3' } });
    expect(await screen.findByText(/No hay productos activos/)).toBeDefined();
    expect(await screen.findByText(/No hay pedidos para/)).toBeDefined();
    fireEvent.change(filtro, { target: { value: '' } });
    expect(await screen.findByText('Pimentón')).toBeDefined();
    expect(await screen.findByText('#78')).toBeDefined();
  });

  it('muestra fichas en celular y permite reintentar solo el listado con error', async () => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      media, matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }));
    let fallo = true;
    montar('administrador', (url) => {
      if (fallo && url.pathname === '/api/admin/productos') return Response.json({}, { status: 503 });
      return respuesta(url);
    }, true);
    const lista = await screen.findByRole('list', { name: 'Pedidos' });
    expect(within(lista).getByText('Pedido #45')).toBeDefined();
    expect(within(lista).getByText('Entregado')).toBeDefined();
    fallo = false;
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    const inventario = await screen.findByRole('list', { name: 'Productos' });
    expect(within(inventario).getByText('Stock 0')).toBeDefined();
    expect(within(inventario).getByText('Stock 12')).toBeDefined();
  });

  it('retira los datos globales si vence la sesión', async () => {
    const { store } = montar('administrador', (url) => url.pathname === '/api/admin/resumen'
      ? Response.json({}, { status: 401 }) : respuesta(url));
    expect(await screen.findByRole('heading', { name: 'Ingresar' }, { timeout: 4000 })).toBeDefined();
    expect(store.getState().sesion.actual).toBeNull();
    expect(screen.queryByText('Pimentón')).toBeNull();
  });
});
