import { listarCooperativasActivas } from '../models/cooperativas.model.js';
import type { Cooperativa } from '../types/cooperativa.js';

export function obtenerCooperativas(): Promise<Cooperativa[]> {
  return listarCooperativasActivas();
}
