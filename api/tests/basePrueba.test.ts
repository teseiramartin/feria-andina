import { describe, expect, it } from 'vitest';
import { configurarBasePrueba, validarIdentidadPrueba } from './basePrueba.js';

const entorno: NodeJS.ProcessEnv = {
  NODE_ENV: 'test', PRUEBAS_POSTGRES: 'CONFIRMO_BASE_M4_TEST',
  TEST_PGDATABASE: 'feria_andina_m4_test', TEST_PGHOST: '127.0.0.1',
  TEST_PGPORT: '5432', TEST_PGUSER: 'feria_andina_m4_pruebas', TEST_PGPASSWORD: 'dato-sintetico-no-credencial',
};
describe('protección previa a conexiones de integración (sin PostgreSQL)', () => {
  it('acepta la identidad devuelta únicamente para la base y el rol de pruebas', () => {
    expect(() => validarIdentidadPrueba('feria_andina_m4_test', 'feria_andina_m4_pruebas')).not.toThrow();
  });
  it.each([
    ['feria_andina_m3', 'feria_andina_m4_pruebas'],
    ['feria_andina_m4', 'feria_andina_m4_pruebas'],
    ['feria_andina_m4_test', 'postgres'], [undefined, undefined],
  ])('bloquea identidad efectiva incorrecta %#', (base, usuario) => {
    expect(() => validarIdentidadPrueba(base, usuario)).toThrow('destino PostgreSQL incorrecto');
  });
  it('acepta únicamente configuración explícita de test', () => {
    expect(configurarBasePrueba(entorno).database).toBe('feria_andina_m4_test');
  });
  it.each([
    ['NODE_ENV', 'production'], ['PRUEBAS_POSTGRES', ''],
    ['TEST_PGDATABASE', 'feria_andina_m3'], ['TEST_PGDATABASE', 'feria_andina_m4'],
    ['TEST_PGDATABASE', 'otra_test'], ['TEST_PGHOST', 'servidor-remoto'],
    ['TEST_PGUSER', 'postgres'], ['TEST_PGPASSWORD', ''],
    ['TEST_PGPORT', '0'], ['TEST_PGPORT', '65536'], ['TEST_PGPORT', 'abc'],
  ])('bloquea %s inválido', (campo, valor) => {
    expect(() => configurarBasePrueba({ ...entorno, [campo]: valor })).toThrow();
  });
  it('no acepta PGDATABASE de la aplicación como reemplazo de TEST_PGDATABASE', () => {
    const sinBase: NodeJS.ProcessEnv = { ...entorno, PGDATABASE: 'feria_andina_m4_test' };
    delete sinBase.TEST_PGDATABASE;
    expect(() => configurarBasePrueba(sinBase)).toThrow();
  });
});
