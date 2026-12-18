import { randomBytes } from 'node:crypto';
import { compare, hash } from 'bcryptjs';
import { SignJWT } from 'jose';
import { obtenerConfiguracionJwt } from '../config/autenticacion.js';
import { buscarCredenciales } from '../models/usuarios.model.js';
import type { EntradaLogin, Sesion, UsuarioAutenticado } from '../types/autenticacion.js';
import { ErrorPedido } from '../utils/errores.js';

const DURACION_SESION_SEGUNDOS = 3600;
let hashSenuelo: Promise<string> | undefined;

function puedeIniciarSesion(usuario: UsuarioAutenticado) {
  if (usuario.rol === 'cooperativa') return usuario.cooperativa_id !== null;
  return (usuario.rol === 'consumidor' || usuario.rol === 'administrador') && usuario.cooperativa_id === null;
}

function usuarioDeSesion({ id, nombre, rol, cooperativa_id }: UsuarioAutenticado): UsuarioAutenticado {
  return { id, nombre, rol, cooperativa_id };
}

export function recuperarSesion(usuario: UsuarioAutenticado, expiresIn: number): Sesion {
  if (!puedeIniciarSesion(usuario)) {
    throw new ErrorPedido(401, 'NO_AUTENTICADO', 'La sesión ya no está disponible');
  }
  return { usuario: usuarioDeSesion(usuario), expires_in: expiresIn };
}

export async function iniciarSesion({ correo, contrasena }: EntradaLogin): Promise<Sesion & { token: string }> {
  const cuenta = await buscarCredenciales(correo);
  const hashGuardado = cuenta?.contrasena_hash ?? await (hashSenuelo ??= hash(randomBytes(32).toString('hex'), 12));
  const valida = await compare(contrasena, hashGuardado);
  if (!valida || !cuenta || !puedeIniciarSesion(cuenta)) {
    throw new ErrorPedido(401, 'CREDENCIALES_INVALIDAS', 'Correo o contraseña inválidos');
  }
  const { clave, emisor, audiencia } = obtenerConfiguracionJwt();
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(cuenta.id))
    .setIssuer(emisor)
    .setAudience(audiencia)
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SESION_SEGUNDOS}s`)
    .sign(clave);
  return {
    token,
    expires_in: DURACION_SESION_SEGUNDOS,
    usuario: usuarioDeSesion(cuenta),
  };
}
