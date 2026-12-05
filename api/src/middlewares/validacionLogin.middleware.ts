import type { EntradaLogin, ManejadorApi } from '../types/autenticacion.js';
import { camposExactos, entradaInvalida, esObjeto } from './validacion.middleware.js';

export const validarLogin: ManejadorApi<unknown, { entradaLogin: EntradaLogin }> = (req, res, next) => {
  const cuerpo = req.body;
  if (!esObjeto(cuerpo) || !camposExactos(cuerpo, ['correo', 'contrasena'])
    || typeof cuerpo.correo !== 'string' || typeof cuerpo.contrasena !== 'string') {
    entradaInvalida('Se requieren únicamente correo y contrasena');
  }
  const correo = cuerpo.correo.trim().toLowerCase();
  if (correo.length > 254 || correo.includes('\0') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
    || cuerpo.contrasena.length === 0 || Buffer.byteLength(cuerpo.contrasena, 'utf8') > 72) {
    entradaInvalida('Correo o contraseña fuera del formato admitido');
  }
  res.locals.entradaLogin = { correo, contrasena: cuerpo.contrasena };
  next();
};
