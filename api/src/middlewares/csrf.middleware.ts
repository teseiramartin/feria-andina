import type { RequestHandler } from 'express';
import { ErrorPedido } from '../utils/errores.js';

// Esta API solo admite la web del mismo origen. Sin CORS, una página externa
// no puede enviar la cabecera personalizada sin superar antes un preflight.
export const protegerCsrf: RequestHandler = (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const origen = req.get('Origin');
  const sitio = req.get('Sec-Fetch-Site');
  const protocolo = process.env.NODE_ENV === 'production' ? 'https' : req.protocol;
  if (req.get('X-Feria-CSRF') !== '1'
    || (sitio !== undefined && sitio !== 'same-origin')
    || (origen !== undefined && origen !== `${protocolo}://${req.get('Host')}`)) {
    throw new ErrorPedido(403, 'CSRF_INVALIDO', 'Solicitud de origen no admitido');
  }
  next();
};
