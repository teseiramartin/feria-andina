import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Sesion } from '../../types/sesion';

export interface EstadoSesion {
  actual: (Sesion & { venceEn: number }) | null;
  expirada: boolean;
}

const inicial: EstadoSesion = { actual: null, expirada: false };

const sesionSlice = createSlice({
  name: 'sesion',
  initialState: inicial,
  reducers: {
    guardarSesion: {
      prepare(sesion: Sesion) {
        return { payload: { ...sesion, venceEn: Date.now() + sesion.expires_in * 1000 } };
      },
      reducer(_estado, { payload }: PayloadAction<Sesion & { venceEn: number }>): EstadoSesion {
        return { actual: payload, expirada: false };
      },
    },
    cerrarSesion: () => inicial,
    expirarSesion: (): EstadoSesion => ({ actual: null, expirada: true }),
  },
});

export const { guardarSesion, cerrarSesion, expirarSesion } = sesionSlice.actions;
export default sesionSlice.reducer;
