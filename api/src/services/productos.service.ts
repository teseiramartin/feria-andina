import { existeCooperativa } from '../models/cooperativas.model.js';
import { listarProductos } from '../models/productos.model.js';
import type { ConsultaCatalogo, Producto } from '../types/producto.js';
import { ErrorHttp } from '../utils/errores.js';

export async function obtenerCatalogo(consulta: ConsultaCatalogo): Promise<Producto[]> {
  if (!(await existeCooperativa(consulta.cooperativaId))) {
    throw new ErrorHttp(404, 'Cooperativa no encontrada');
  }
  return listarProductos(consulta);
}
