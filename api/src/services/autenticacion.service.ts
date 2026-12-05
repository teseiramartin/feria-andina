import { randomBytes } from 'node:crypto';
import { compare, hash } from 'bcryptjs';
import { SignJWT } from 'jose';
import { obtenerConfiguracionJwt } from '../config/autenticacion.js';
import { buscarCredenciales } from '../models/usuarios.model.js';
import type { EntradaLogin, Sesion } from '../types/autenticacion.js';
import { ErrorPedido } from '../utils/errores.js';

const DURACION_SESION_SEGUNDOS = 3600;
let hashSenuelo: Promise<string> | undefined;

export async function iniciarSesion({ correo, contrasena }: EntradaLogin): Promise<Sesion> {
  const cuenta = await buscarCredenciales(correo);
  const hashGuardado = cuenta?.contrasena_hash ?? await (hashSenuelo ??= hash(randomBytes(32).toString('hex'), 12));
  const valida = await compare(contrasena, hashGuardado);
  if (!valida || !cuenta || (cuenta.rol === 'cooperativa' && cuenta.cooperativa_id === null)) {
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
    usuario: { id: cuenta.id, rol: cuenta.rol, cooperativa_id: cuenta.cooperativa_id },
  };
}
