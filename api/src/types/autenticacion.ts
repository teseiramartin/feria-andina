import type { RequestHandler } from 'express';

export interface UsuarioAutenticado {
  id: number;
  nombre: string;
  rol: 'consumidor' | 'cooperativa' | 'administrador';
  cooperativa_id: number | null;
}

export interface EntradaLogin {
  correo: string;
  contrasena: string;
}

export interface Sesion {
  expires_in: number;
  usuario: UsuarioAutenticado;
}

export type ManejadorApi<Respuesta = unknown, Datos extends object = object> = RequestHandler<
  Record<string, string>, Respuesta, unknown, Record<string, unknown>,
  { usuario: UsuarioAutenticado; expiresIn: number; cooperativaId: number; errorEstructurado: boolean } & Datos
>;
