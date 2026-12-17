import { configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { feriaApi } from '../services/feriaApi';
import carrito, { vaciarCarrito } from './slices/carritoSlice';
import catalogo from './slices/catalogoSlice';
import sesion, { cerrarSesion, expirarSesion } from './slices/sesionSlice';

export function crearStore() {
  const eventos = createListenerMiddleware();
  eventos.startListening({
    matcher: isAnyOf(cerrarSesion, expirarSesion),
    effect: (_accion, contexto) => {
      contexto.dispatch(feriaApi.util.resetApiState());
      contexto.dispatch(vaciarCarrito());
    },
  });
  return configureStore({
    reducer: { carrito, catalogo, sesion, [feriaApi.reducerPath]: feriaApi.reducer },
    middleware: (base) => base().prepend(eventos.middleware).concat(feriaApi.middleware),
    devTools: false,
  });
}

export const store = crearStore();
export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
