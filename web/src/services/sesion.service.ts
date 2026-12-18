import type { Sesion } from '../types/sesion';
import { mensajeApi } from './erroresApi';

export const cabeceraCsrf = { 'X-Feria-CSRF': '1' };

function esSesion(valor: unknown): valor is Sesion {
  if (typeof valor !== 'object' || valor === null || !('expires_in' in valor) || typeof valor.expires_in !== 'number'
    || !Number.isFinite(valor.expires_in) || valor.expires_in <= 0
    || !('usuario' in valor) || typeof valor.usuario !== 'object' || valor.usuario === null) return false;
  const { usuario } = valor;
  if (!('id' in usuario) || typeof usuario.id !== 'number' || !Number.isInteger(usuario.id) || usuario.id < 1
    || !('nombre' in usuario) || typeof usuario.nombre !== 'string' || !usuario.nombre.trim()
    || !('rol' in usuario) || !('cooperativa_id' in usuario)) return false;
  return usuario.rol === 'consumidor' || usuario.rol === 'administrador' ? usuario.cooperativa_id === null
    : usuario.rol === 'cooperativa' && typeof usuario.cooperativa_id === 'number'
      && Number.isInteger(usuario.cooperativa_id) && usuario.cooperativa_id > 0;
}

export async function iniciarSesion(correo: string, contrasena: string, signal: AbortSignal): Promise<Sesion> {
  const respuesta = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { ...cabeceraCsrf, 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo, contrasena }),
    signal,
  });
  const datos: unknown = await respuesta.json().catch(() => undefined);
  const mensaje = 'No se pudo iniciar sesión. Verificá tu conexión e intentá de nuevo.';
  if (!respuesta.ok) throw new Error(mensajeApi({ data: datos }, mensaje));
  return validarSesion(datos);
}

function validarSesion(datos: unknown): Sesion {
  if (!esSesion(datos)) throw new Error('Respuesta de sesión inválida');
  return { usuario: datos.usuario, expires_in: datos.expires_in };
}

export async function recuperarSesion(signal: AbortSignal): Promise<Sesion | null> {
  const respuesta = await fetch('/api/auth/me', {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (respuesta.status === 401) return null;
  if (!respuesta.ok) throw new Error('No se pudo verificar la sesión');
  return validarSesion(await respuesta.json());
}

export async function finalizarSesion(): Promise<void> {
  const respuesta = await fetch('/api/auth/logout', {
    method: 'POST', credentials: 'same-origin', headers: cabeceraCsrf,
  });
  if (respuesta.status !== 204) throw new Error('No se pudo cerrar la sesión');
}
