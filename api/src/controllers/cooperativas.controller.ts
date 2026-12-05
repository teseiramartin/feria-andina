import type { RequestHandler } from 'express';
import { obtenerCooperativas } from '../services/cooperativas.service.js';
import type { Cooperativa } from '../types/cooperativa.js';

export const listarCooperativas: RequestHandler<object, Cooperativa[], unknown> = async (_req, res) => {
  res.json(await obtenerCooperativas());
};
