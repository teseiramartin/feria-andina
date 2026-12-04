import type { ConsultaCatalogo, Producto } from '../types/producto';

function esProducto(valor: unknown): valor is Producto {
  return typeof valor === 'object' && valor !== null
    && 'id' in valor && typeof valor.id === 'number' && Number.isInteger(valor.id) && valor.id > 0
    && 'nombre' in valor && typeof valor.nombre === 'string'
    && 'precio' in valor && typeof valor.precio === 'number' && Number.isFinite(valor.precio) && valor.precio >= 0
    && 'stock' in valor && typeof valor.stock === 'number' && Number.isInteger(valor.stock) && valor.stock >= 0;
}

/** Consulta la API a través del proxy de Vite; valida el JSON antes de usarlo. */
export async function obtenerProductos(
  consulta: ConsultaCatalogo,
  signal: AbortSignal,
): Promise<Producto[]> {
  const parametros = new URLSearchParams({
    cooperativaId: String(consulta.cooperativaId),
    pagina: String(consulta.pagina),
  });
  const respuesta = await fetch(`/api/productos?${parametros.toString()}`, { signal });
  let datos: unknown;
  try {
    datos = await respuesta.json();
  } catch {
    // Un proxy sin backend disponible puede responder sin JSON.
    throw new Error('No se pudo cargar el catálogo');
  }
  if (!respuesta.ok) {
    const mensaje = typeof datos === 'object' && datos !== null
      && 'error' in datos && typeof datos.error === 'string'
      ? datos.error : 'No se pudo cargar el catálogo';
    throw new Error(mensaje);
  }
  if (!Array.isArray(datos) || !datos.every(esProducto)) {
    throw new Error('La respuesta del catálogo no tiene el formato esperado');
  }
  return datos;
}
