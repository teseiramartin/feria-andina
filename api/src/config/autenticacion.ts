export function obtenerConfiguracionJwt() {
  const claveBase64 = process.env.JWT_CLAVE_BASE64;
  const emisor = process.env.JWT_EMISOR;
  const audiencia = process.env.JWT_AUDIENCIA;
  if (!claveBase64 || !emisor?.trim() || !audiencia?.trim()) {
    throw new Error('Configuración JWT incompleta');
  }
  const clave = Buffer.from(claveBase64, 'base64');
  if (clave.length < 32 || clave.toString('base64') !== claveBase64) {
    throw new Error('Configuración de clave JWT inválida');
  }
  return { clave, emisor, audiencia };
}
