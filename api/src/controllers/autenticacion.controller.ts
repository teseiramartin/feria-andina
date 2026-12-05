import { iniciarSesion } from '../services/autenticacion.service.js';
import type { EntradaLogin, ManejadorApi, Sesion } from '../types/autenticacion.js';

export const iniciarSesionUsuario: ManejadorApi<Sesion, { entradaLogin: EntradaLogin }> = async (_req, res) => {
  const sesion = await iniciarSesion(res.locals.entradaLogin);
  res.set('Cache-Control', 'no-store').json(sesion);
};
