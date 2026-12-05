import type { Sesion } from '../types/sesion';
import { mensajeApi } from './erroresApi';

function esSesion(valor: unknown): valor is Sesion {
  if (typeof valor !== 'object' || valor === null || !('token' in valor) || typeof valor.token !== 'string'
    || !valor.token || !('expires_in' in valor) || typeof valor.expires_in !== 'number'
    || !Number.isFinite(valor.expires_in) || valor.expires_in <= 0
    || !('usuario' in valor) || typeof valor.usuario !== 'object' || valor.usuario === null) return false;
  const { usuario } = valor;
  if (!('id' in usuario) || typeof usuario.id !== 'number' || !Number.isInteger(usuario.id) || usuario.id < 1
    || !('rol' in usuario) || !('cooperativa_id' in usuario)) return false;
  return usuario.rol === 'consumidor' ? usuario.cooperativa_id === null
    : usuario.rol === 'cooperativa' && typeof usuario.cooperativa_id === 'number'
      && Number.isInteger(usuario.cooperativa_id) && usuario.cooperativa_id > 0;
}

export async function iniciarSesion(correo: string, contrasena: string, signal: AbortSignal): Promise<Sesion> {
  const respuesta = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo, contrasena }),
    signal,
  });
  const datos: unknown = await respuesta.json().catch(() => undefined);
  const mensaje = 'No se pudo iniciar sesión. Verificá tu conexión e intentá de nuevo.';
  if (!respuesta.ok) throw new Error(mensajeApi({ data: datos }, mensaje));
  if (!esSesion(datos)) throw new Error(mensaje);
  return datos;
}
