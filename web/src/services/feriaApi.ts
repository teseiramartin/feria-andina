import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { expirarSesion, type EstadoSesion } from '../store/slices/sesionSlice';
import type { Cooperativa, VentaPorProductoMes } from '../types/cooperativa';
import type { EstadoGestion, NuevoPedido, PedidoConsultado, PedidoCreado, ResumenPedido } from '../types/pedido';
import type { DatosProducto, EdicionProducto, ProductoPropio } from '../types/producto';

function sesionActual(estado: unknown) {
  return (estado as { sesion: EstadoSesion }).sesion.actual;
}

const peticionApi = fetchBaseQuery({
  baseUrl: new URL('/api/', window.location.origin).href,
  prepareHeaders(cabeceras, contexto) {
    if (contexto.endpoint !== 'cooperativas') {
      const sesion = sesionActual(contexto.getState());
      if (sesion) cabeceras.set('Authorization', `Bearer ${sesion.token}`);
    }
    return cabeceras;
  },
});

export const feriaApi = createApi({
  reducerPath: 'feriaApi',
  baseQuery: async (argumento, contexto, opciones) => {
    const sesion = sesionActual(contexto.getState());
    if (contexto.endpoint !== 'cooperativas' && sesion && sesion.venceEn <= Date.now()) {
      contexto.dispatch(expirarSesion());
      return { error: { status: 401, data: undefined } };
    }
    const resultado = await peticionApi(argumento, contexto, opciones);
    if (resultado.error?.status === 401 && contexto.endpoint !== 'cooperativas'
      && sesion && sesionActual(contexto.getState())?.token === sesion.token) {
      contexto.dispatch(expirarSesion());
    }
    return resultado;
  },
  tagTypes: ['ProductosPropios', 'Pedidos', 'Ventas'],
  endpoints: (construir) => ({
    cooperativas: construir.query<Cooperativa[], void>({ query: () => 'cooperativas' }),
    productosPropios: construir.query<ProductoPropio[], void>({
      query: () => 'cooperativa/productos',
      providesTags: ['ProductosPropios'],
    }),
    crearProducto: construir.mutation<ProductoPropio, DatosProducto>({
      query: (body) => ({ url: 'cooperativa/productos', method: 'POST', body }),
      invalidatesTags: (_resultado, error) => error ? [] : ['ProductosPropios'],
    }),
    editarProducto: construir.mutation<ProductoPropio, { id: number; datos: EdicionProducto }>({
      query: ({ id, datos }) => ({ url: `cooperativa/productos/${id}`, method: 'PUT', body: datos }),
      invalidatesTags: (_resultado, error) => error ? [] : ['ProductosPropios'],
    }),
    eliminarProducto: construir.mutation<void, number>({
      query: (id) => ({ url: `cooperativa/productos/${id}`, method: 'DELETE' }),
      invalidatesTags: (_resultado, error) => error ? [] : ['ProductosPropios'],
    }),
    pedidos: construir.query<ResumenPedido[], void>({
      query: () => 'pedidos',
      providesTags: [{ type: 'Pedidos', id: 'LISTA' }],
    }),
    detallePedido: construir.query<PedidoConsultado, number>({
      query: (id) => `pedidos/${id}`,
      providesTags: (_resultado, _error, id) => [{ type: 'Pedidos', id }],
    }),
    crearPedido: construir.mutation<PedidoCreado, NuevoPedido>({
      query: (body) => ({ url: 'pedidos', method: 'POST', body }),
      invalidatesTags: (_resultado, error) => error ? [] : [{ type: 'Pedidos', id: 'LISTA' }],
    }),
    confirmarPedido: construir.mutation<PedidoConsultado, number>({
      query: (id) => ({ url: `pedidos/${id}/confirmacion`, method: 'POST' }),
      invalidatesTags: (_resultado, error, id) => error ? [] : [{ type: 'Pedidos', id }, { type: 'Pedidos', id: 'LISTA' }],
    }),
    actualizarEstadoPedido: construir.mutation<PedidoConsultado, { id: number; estado: EstadoGestion }>({
      query: ({ id, estado }) => ({ url: `pedidos/${id}/estado`, method: 'PATCH', body: { estado } }),
      invalidatesTags: (_resultado, error, { id }) => error ? [] : [
        { type: 'Pedidos', id }, { type: 'Pedidos', id: 'LISTA' }, 'Ventas',
      ],
    }),
    ventas: construir.query<VentaPorProductoMes[], string>({
      query: (mes) => ({ url: 'cooperativa/ventas', params: mes ? { mes } : undefined }),
      providesTags: ['Ventas'],
    }),
  }),
});

export const {
  useCooperativasQuery, useProductosPropiosQuery, useCrearProductoMutation, useEditarProductoMutation,
  useEliminarProductoMutation, usePedidosQuery, useDetallePedidoQuery, useLazyDetallePedidoQuery,
  useCrearPedidoMutation, useConfirmarPedidoMutation, useActualizarEstadoPedidoMutation, useVentasQuery,
} = feriaApi;
