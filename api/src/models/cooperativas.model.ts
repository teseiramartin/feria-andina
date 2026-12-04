import { consultar } from '../config/basedatos.js';

export async function existeCooperativa(cooperativaId: number): Promise<boolean> {
  const filas = await consultar<{ existe: boolean }>(
    'SELECT EXISTS (SELECT 1 FROM cooperativas WHERE id = $1) AS existe',
    [cooperativaId],
  );
  return filas[0]?.existe === true;
}
