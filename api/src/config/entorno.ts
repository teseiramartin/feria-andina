/** Lee puertos del proceso sin cargar archivos .env ni mostrar sus valores. */
export function obtenerPuerto(nombre: string, predeterminado: number): number {
  const valor = process.env[nombre];
  if (valor === undefined) return predeterminado;
  const puerto = Number(valor);
  if (!/^\d+$/.test(valor) || !Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
    throw new Error(`Configuración inválida: ${nombre}`);
  }
  return puerto;
}

export function validarBaseDatos(): void {
  if (!process.env.PGDATABASE?.trim()) {
    throw new Error('Configurá PGDATABASE explícitamente antes de iniciar el backend');
  }
}
