import { consultar } from '../config/basedatos.js';
import type { UsuarioAutenticado } from '../types/autenticacion.js';

export async function buscarUsuarioHabilitado(id: number): Promise<UsuarioAutenticado | undefined> {
  const filas = await consultar<UsuarioAutenticado>(
    'SELECT id, rol FROM usuarios WHERE id = $1 AND habilitado = true', [id],
  );
  return filas[0];
}
