type ItemCarrito = {
  precio: number;
  cantidad: number;
  descuento?: number;
};

export function calcularTotal(items: ItemCarrito[]): number {
  if (items.some(({ cantidad }) => cantidad < 0)) {
    throw new Error("Cantidad inválida");
  }

  const total = items.reduce(
    (suma, { precio, cantidad, descuento = 0 }) =>
      suma + precio * cantidad * (1 - descuento),
    0,
  );

  return Math.round(total * 100) / 100;
}
