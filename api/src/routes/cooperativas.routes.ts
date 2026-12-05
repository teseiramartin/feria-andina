import { Router } from 'express';
import { listarCooperativas } from '../controllers/cooperativas.controller.js';

export const cooperativasRouter = Router();
cooperativasRouter.get('/cooperativas', listarCooperativas);
