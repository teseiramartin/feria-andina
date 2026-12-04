import { configureStore } from '@reduxjs/toolkit';
import catalogo from './slices/catalogoSlice';

export function crearStore() {
  return configureStore({ reducer: { catalogo } });
}

export const store = crearStore();
export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
