import { feriaApi } from './feriaApi';
import type { PedidoAdministracion, ProductoAdministracion, ResumenAdministracion } from '../types/administracion';

function consulta(url: string, cooperativaId: number | null) {
  return { url, params: cooperativaId === null ? undefined : { cooperativaId } };
}

const administracion = feriaApi.injectEndpoints({
  endpoints: (construir) => ({
    resumenAdministracion: construir.query<ResumenAdministracion, number | null>({
      query: (id) => consulta('admin/resumen', id),
    }),
    productosAdministracion: construir.query<ProductoAdministracion[], number | null>({
      query: (id) => consulta('admin/productos', id),
    }),
    pedidosAdministracion: construir.query<PedidoAdministracion[], number | null>({
      query: (id) => consulta('admin/pedidos', id),
    }),
  }),
});

export const { useResumenAdministracionQuery, useProductosAdministracionQuery, usePedidosAdministracionQuery }
  = administracion;
