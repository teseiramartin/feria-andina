import { ThemeProvider } from '@mui/material/styles';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { Pedidos } from '../src/pages/pedidos/Pedidos';
import { crearStore } from '../src/store';
import { finalizarEnvio, iniciarEnvio } from '../src/store/slices/carritoSlice';
import { guardarSesion } from '../src/store/slices/sesionSlice';
import { temaFeria } from '../src/theme/feria';
import type { Compra } from '../src/types/pedido';

function compra(id: number, estado: Compra['estado'] = 'recibido'): Compra {
  const fecha = '2026-12-04T21:00:00.000Z';
  return {
    id, estado, fecha_creacion: fecha, fecha_actualizacion: fecha, fecha_entrega: null,
    consumidor_id: 7, cooperativa_id: 2, cooperativa_nombre: 'Tejedoras de la Puna', total: 37.50,
  };
}

function conDetalle(pedido: Compra) {
  return {
    ...pedido,
    items: [{
      id: 23, pedido_id: pedido.id, producto_id: 9, producto_nombre: 'Ovillo de lana cruda',
      cantidad: 3, precio_unitario: 12.50,
    }],
  };
}

function montar(responder: (ruta: string, solicitud: Request) => Response, gestionar = false) {
  const store = crearStore();
  store.dispatch(guardarSesion({
    expires_in: 3600,
    usuario: gestionar ? { id: 8, nombre: 'Coordinación', rol: 'cooperativa', cooperativa_id: 2 }
      : { id: 7, nombre: 'Ana', rol: 'consumidor', cooperativa_id: null },
  }));
  const solicitudes: string[] = [];
  vi.stubGlobal('fetch', async (solicitud: Request) => {
    const url = new URL(solicitud.url);
    const ruta = url.pathname + url.search;
    solicitudes.push(solicitud.method + ' ' + ruta);
    return responder(ruta, solicitud);
  });
  render(<Provider store={store}><ThemeProvider theme={temaFeria}><Pedidos gestionar={gestionar} /></ThemeProvider></Provider>, {
    reactStrictMode: true,
  });
  return { store, solicitudes };
}

describe('Historial de pedidos', () => {
  it('identifica cada compra cerrada y permite consultar sus precios históricos sin cargar el catálogo', async () => {
    const pedido = compra(8);
    const { solicitudes } = montar((ruta) => {
      if (ruta === '/api/pedidos?limite=10') return Response.json({ pedidos: [pedido], siguiente_cursor: null });
      if (ruta === '/api/pedidos/8') return Response.json(conDetalle(pedido));
      throw Error(ruta);
    });
    expect(await screen.findByRole('heading', { name: pedido.cooperativa_nombre })).toBeDefined();
    expect(screen.getByText(/Pedido #8/).querySelector('time')?.dateTime).toBe(pedido.fecha_creacion);
    expect(screen.getByText('Recibido')).toBeDefined();
    expect(screen.getByText(/37,50/)).toBeDefined();
    expect(screen.queryByText('Ver más pedidos')).toBeNull();
    expect(solicitudes).toEqual(['GET /api/pedidos?limite=10']);

    const abrir = screen.getByRole('button', { name: 'Ver detalle del pedido #8', expanded: false });
    expect(abrir.tagName).toBe('BUTTON');
    abrir.focus();
    fireEvent.click(abrir);
    const producto = await screen.findByText('Ovillo de lana cruda');
    expect(producto.closest('[id]')?.id).toBe(abrir.getAttribute('aria-controls'));
    expect(screen.getByText(/Cantidad 3 .*12,50 por unidad/)).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar detalle del pedido #8', expanded: true }));
    expect(screen.queryByText('Ovillo de lana cruda')).toBeNull();
    expect(document.activeElement).toBe(abrir);
    expect(solicitudes).toEqual(['GET /api/pedidos?limite=10', 'GET /api/pedidos/8']);
  });

  it.each(['consumidor', 'cooperativa'])('%s agrega lotes de diez, conserva detalles abiertos y enfoca el primer pedido nuevo', async (rol) => {
    const todos = Array.from({ length: 21 }, (_, indice) => compra(21 - indice));
    const { solicitudes } = montar((ruta) => {
      if (ruta === '/api/pedidos?limite=10') return Response.json({ pedidos: todos.slice(0, 10), siguiente_cursor: 11 });
      if (ruta === '/api/pedidos/21') return Response.json(conDetalle(compra(21)));
      if (ruta === '/api/pedidos?limite=10&cursor=11') return Response.json({
        pedidos: todos.slice(10, 20), siguiente_cursor: 1,
      });
      if (ruta === '/api/pedidos?limite=10&cursor=1') return Response.json({ pedidos: todos.slice(20), siguiente_cursor: null });
      throw Error(ruta);
    }, rol === 'cooperativa');
    const ids = () => screen.getAllByText(/^Pedido #/).map((texto) => texto.textContent?.split(' · ')[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Ver detalle del pedido #21' }));
    expect(await screen.findByText('Ovillo de lana cruda')).toBeDefined();
    expect(ids()).toHaveLength(10);
    fireEvent.click(screen.getByText('Ver más pedidos'));
    await screen.findByText(/^Pedido #11 /);
    expect(ids()).toHaveLength(20);
    fireEvent.click(screen.getByText('Ver más pedidos'));
    const ultimo = await screen.findByText(/^Pedido #1 /);
    await waitFor(() => expect(document.activeElement).toBe(ultimo.closest('li')));
    expect(ids()).toEqual(todos.map((pedido) => 'Pedido #' + pedido.id));
    expect(screen.queryByText('Ver más pedidos')).toBeNull();
    expect(screen.getByText('Ovillo de lana cruda')).toBeDefined();
    expect(solicitudes).toHaveLength(4);
  });

  it('permite reintentar un lote fallido sin perder ni duplicar las compras anteriores', async () => {
    let intentos = 0;
    const primera = Array.from({ length: 10 }, (_, indice) => compra(11 - indice));
    montar((ruta) => {
      if (ruta === '/api/pedidos?limite=10') return Response.json({ pedidos: primera, siguiente_cursor: 1 });
      if (ruta === '/api/pedidos?limite=10&cursor=1') {
        if (++intentos === 1) return Response.json({}, { status: 503 });
        return Response.json({ pedidos: [compra(1)], siguiente_cursor: null });
      }
      throw Error(ruta);
    });
    fireEvent.click(await screen.findByText('Ver más pedidos'));
    expect(await screen.findByText(/No se pudieron cargar más pedidos/)).toBeDefined();
    expect(screen.getAllByText(/^Pedido #/)).toHaveLength(10);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByText('Ver más pedidos')));
    fireEvent.click(screen.getByText('Ver más pedidos'));
    await screen.findByText(/^Pedido #1 /);
    expect(screen.getAllByText(/^Pedido #/)).toHaveLength(11);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('respeta el envío desde el carrito y confirma el pendiente una sola vez', async () => {
    let pedido = compra(3, 'pendiente');
    const { store, solicitudes } = montar((ruta, solicitud) => {
      if (ruta === '/api/pedidos?limite=10') return Response.json({ pedidos: [pedido], siguiente_cursor: null });
      if (ruta === '/api/pedidos/3') return Response.json(conDetalle(pedido));
      if (ruta === '/api/pedidos/3/confirmacion' && solicitud.method === 'POST') {
        pedido = compra(3);
        return Response.json(conDetalle(pedido));
      }
      throw Error(ruta);
    });
    fireEvent.click(await screen.findByText('Ver detalle'));
    const confirmar = await screen.findByRole('button', { name: 'Confirmar pedido' });
    act(() => { store.dispatch(iniciarEnvio()); });
    expect(confirmar).toHaveProperty('disabled', true);
    act(() => { store.dispatch(finalizarEnvio()); });
    fireEvent.click(confirmar);
    fireEvent.click(confirmar);
    expect(await screen.findByText('Recibido')).toBeDefined();
    expect(solicitudes.filter((ruta) => ruta.startsWith('POST'))).toEqual(['POST /api/pedidos/3/confirmacion']);
  });
});
