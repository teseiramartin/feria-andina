import { consultar } from '../config/basedatos.js';
import type { UsuarioAutenticado } from '../types/autenticacion.js';

interface UsuarioConCredenciales extends UsuarioAutenticado {
  contrasena_hash: string;
}

export async function buscarUsuarioHabilitado(id: number): Promise<UsuarioAutenticado | undefined> {
  const filas = await consultar<UsuarioAutenticado>(
    `SELECT u.id, u.nombre, u.rol, c.id AS cooperativa_id
     FROM usuarios u LEFT JOIN cooperativas c ON c.id = u.cooperativa_id AND c.activa
     WHERE u.id = $1 AND u.habilitado`, [id],
  );
  return filas[0];
}

export async function buscarCredenciales(correo: string): Promise<UsuarioConCredenciales | undefined> {
  const filas = await consultar<UsuarioConCredenciales>(
    `SELECT u.id, u.nombre, u.rol, c.id AS cooperativa_id, u.contrasena_hash
     FROM usuarios u LEFT JOIN cooperativas c ON c.id = u.cooperativa_id AND c.activa
     WHERE u.correo = $1 AND u.habilitado AND u.contrasena_hash IS NOT NULL`, [correo],
  );
  return filas[0];
}
