import { configuracionCookie } from '../config/autenticacion.js';
import { iniciarSesion, recuperarSesion } from '../services/autenticacion.service.js';
import type { EntradaLogin, ManejadorApi, Sesion } from '../types/autenticacion.js';

export const iniciarSesionUsuario: ManejadorApi<Sesion, { entradaLogin: EntradaLogin }> = async (_req, res) => {
  const { token, usuario, expires_in } = await iniciarSesion(res.locals.entradaLogin);
  const { nombre, opciones } = configuracionCookie();
  res.cookie(nombre, token, { ...opciones, maxAge: expires_in * 1000 }).json({ usuario, expires_in });
};

export const consultarSesion: ManejadorApi<Sesion> = (_req, res) => {
  res.json(recuperarSesion(res.locals.usuario, res.locals.expiresIn));
};

export const cerrarSesion: ManejadorApi = (_req, res) => {
  const { nombre, opciones } = configuracionCookie();
  res.clearCookie(nombre, opciones).status(204).end();
};
