const pesos = new Intl.NumberFormat('es-AR', {
  style: 'currency', currency: 'ARS', minimumFractionDigits: 2, maximumFractionDigits: 2,
});

const enteros = new Intl.NumberFormat('es-AR');

export const formatearPrecio = (precio: number) => pesos.format(precio);

export function formatearImporteExacto(importe: string) {
  const [entero = '0', centavos = '00'] = importe.split('.');
  return pesos.formatToParts(BigInt(entero)).map((parte) => parte.type === 'fraction' ? centavos : parte.value).join('');
}

export const formatearUnidades = (unidades: string) => enteros.format(BigInt(unidades));
