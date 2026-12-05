import { jwtVerify, errors } from 'jose';
import { obtenerConfiguracionJwt } from '../config/autenticacion.js';
import { buscarUsuarioHabilitado } from '../models/usuarios.model.js';
import { MAXIMO_ENTERO } from '../types/pedido.js';
import type { ManejadorApi } from '../types/autenticacion.js';
import { ErrorPedido } from '../utils/errores.js';

function noAutenticado(): ErrorPedido {
  return new ErrorPedido(401, 'NO_AUTENTICADO', 'Token de autenticación ausente o inválido');
}

export const autenticar: ManejadorApi = async (req, res, next) => {
  const cabecera = req.get('authorization');
  const coincidencia = cabecera?.match(/^Bearer ([^\s]+)$/i);
  if (!coincidencia?.[1]) throw noAutenticado();
  // Configuración diferida: GET /productos no depende de JWT.
  const { clave, emisor, audiencia } = obtenerConfiguracionJwt();
  try {
    const { payload } = await jwtVerify(coincidencia[1], clave, {
      algorithms: ['HS256'], issuer: emisor, audience: audiencia,
      requiredClaims: ['sub', 'exp', 'iat'],
    });
    const id = Number(payload.sub);
    if (!payload.sub || !/^[1-9]\d*$/.test(payload.sub)
      || !Number.isSafeInteger(id) || id > MAXIMO_ENTERO) throw noAutenticado();
    const usuario = await buscarUsuarioHabilitado(id);
    if (!usuario) throw noAutenticado();
    res.locals.usuario = usuario;
    next();
  } catch (error: unknown) {
    if (error instanceof errors.JOSEError) throw noAutenticado();
    throw error;
  }
};
