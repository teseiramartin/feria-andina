import { jwtVerify, errors } from 'jose';
import { configuracionCookie, obtenerConfiguracionJwt } from '../config/autenticacion.js';
import { buscarUsuarioHabilitado } from '../models/usuarios.model.js';
import { MAXIMO_ENTERO } from '../types/pedido.js';
import type { ManejadorApi } from '../types/autenticacion.js';
import { ErrorPedido } from '../utils/errores.js';

function noAutenticado(): ErrorPedido {
  return new ErrorPedido(401, 'NO_AUTENTICADO', 'Token de autenticación ausente o inválido');
}

export const autenticar: ManejadorApi = async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  const prefijo = configuracionCookie().nombre + '=';
  const cookies = req.get('cookie')?.split(';').map((par) => par.trim()).filter((par) => par.startsWith(prefijo));
  const token = cookies?.length === 1 && cookies[0]?.slice(prefijo.length);
  if (!token) throw noAutenticado();
  // Configuración diferida: GET /productos no depende de JWT.
  const { clave, emisor, audiencia } = obtenerConfiguracionJwt();
  try {
    const { payload } = await jwtVerify(token, clave, {
      algorithms: ['HS256'], issuer: emisor, audience: audiencia,
      requiredClaims: ['sub', 'exp', 'iat'],
    });
    const id = Number(payload.sub);
    if (!payload.sub || !/^[1-9]\d*$/.test(payload.sub)
      || !Number.isSafeInteger(id) || id > MAXIMO_ENTERO) throw noAutenticado();
    const usuario = await buscarUsuarioHabilitado(id);
    const restante = (payload.exp ?? 0) - Math.floor(Date.now() / 1000);
    if (!usuario || restante <= 0) throw noAutenticado();
    res.locals.expiresIn = restante;
    res.locals.usuario = usuario;
    next();
  } catch (error: unknown) {
    if (error instanceof errors.JOSEError) throw noAutenticado();
    throw error;
  }
};
