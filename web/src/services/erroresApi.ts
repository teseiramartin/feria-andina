function contenidoError(error: unknown) {
  if (typeof error !== 'object' || error === null || !('data' in error)) return undefined;
  const datos = error.data;
  if (typeof datos !== 'object' || datos === null || !('error' in datos)) return undefined;
  return datos.error;
}

export function mensajeApi(error: unknown, alternativa: string): string {
  if (error instanceof Error) return error.message;
  const contenido = contenidoError(error);
  if (typeof contenido === 'string') return contenido;
  if (typeof contenido === 'object' && contenido !== null && 'mensaje' in contenido && typeof contenido.mensaje === 'string') {
    return contenido.mensaje;
  }
  return alternativa;
}

export function codigoApi(error: unknown): string | undefined {
  const contenido = contenidoError(error);
  if (typeof contenido === 'object' && contenido !== null && 'codigo' in contenido && typeof contenido.codigo === 'string') {
    return contenido.codigo;
  }
  return undefined;
}

export function estadoApi(error: unknown): number | string | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error
    && (typeof error.status === 'number' || typeof error.status === 'string')) return error.status;
  return undefined;
}
