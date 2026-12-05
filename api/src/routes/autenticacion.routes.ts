import { Router } from 'express';
import { iniciarSesionUsuario } from '../controllers/autenticacion.controller.js';
import { cuerpoJson, usarErrorEstructurado } from '../middlewares/validacion.middleware.js';
import { validarLogin } from '../middlewares/validacionLogin.middleware.js';

export const autenticacionRouter = Router();
autenticacionRouter.post('/auth/login', usarErrorEstructurado, ...cuerpoJson, validarLogin, iniciarSesionUsuario);
