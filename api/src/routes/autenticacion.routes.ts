import { Router } from 'express';
import { cerrarSesion, consultarSesion, iniciarSesionUsuario } from '../controllers/autenticacion.controller.js';
import { autenticar } from '../middlewares/autenticacion.middleware.js';
import { cuerpoJson, usarErrorEstructurado } from '../middlewares/validacion.middleware.js';
import { validarLogin } from '../middlewares/validacionLogin.middleware.js';

export const autenticacionRouter = Router();
autenticacionRouter.use('/auth', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
autenticacionRouter.post('/auth/login', usarErrorEstructurado, ...cuerpoJson, validarLogin, iniciarSesionUsuario);
autenticacionRouter.get('/auth/me', usarErrorEstructurado, autenticar, consultarSesion);
autenticacionRouter.post('/auth/logout', cerrarSesion);
