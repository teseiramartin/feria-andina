import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { obtenerProductos } from '../../services/productos.service';
import type { AppDispatch, RootState } from '..';
import type { ConsultaCatalogo, Producto } from '../../types/producto';

interface EstadoCatalogo {
  productos: Producto[];
  estado: 'inicial' | 'cargando' | 'listo' | 'error';
  error: string | null;
  consulta: ConsultaCatalogo | null;
  solicitudActual: string | null;
}

const inicial: EstadoCatalogo = {
  productos: [], estado: 'inicial', error: null, consulta: null, solicitudActual: null,
};

export const cargarProductos = createAsyncThunk<
  Producto[], ConsultaCatalogo, { rejectValue: string }
>('catalogo/cargarProductos', async (consulta, { signal, rejectWithValue }) => {
  try {
    return await obtenerProductos(consulta, signal);
  } catch (error: unknown) {
    if (signal.aborted) throw error;
    return rejectWithValue(error instanceof Error ? error.message : 'No se pudo cargar el catálogo');
  }
});

// Durante la confirmación se puede cambiar de página o cooperativa en el catálogo.
export const actualizarCatalogo = () => (despachar: AppDispatch, obtenerEstado: () => RootState) => {
  const { consulta } = obtenerEstado().catalogo;
  if (consulta) void despachar(cargarProductos(consulta));
};

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: inicial,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarProductos.pending, (state, action) => {
        state.estado = 'cargando';
        state.productos = [];
        state.error = null;
        state.consulta = action.meta.arg;
        state.solicitudActual = action.meta.requestId;
      })
      .addCase(cargarProductos.fulfilled, (state, action) => {
        if (state.solicitudActual !== action.meta.requestId) return;
        state.estado = 'listo';
        state.productos = action.payload;
        state.solicitudActual = null;
      })
      .addCase(cargarProductos.rejected, (state, action) => {
        if (state.solicitudActual !== action.meta.requestId) return;
        state.solicitudActual = null;
        if (action.meta.aborted) {
          state.estado = 'inicial';
          return;
        }
        state.estado = 'error';
        state.error = action.payload ?? 'No se pudo cargar el catálogo';
      });
  },
});

export default catalogoSlice.reducer;
