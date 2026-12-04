import type { ManejadorCatalogo } from '../middlewares/validacionCatalogo.middleware.js';
import { obtenerCatalogo } from '../services/productos.service.js';

/** GET /productos?cooperativaId=1&pagina=1: catálogo público, sin autenticación en M3. */
export const obtenerProductos: ManejadorCatalogo = async (_req, res) => {
  res.json(await obtenerCatalogo(res.locals.consulta));
};
