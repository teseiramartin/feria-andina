export interface ItemCarrito {
  precio: number;
  cantidad: number;
  descuento?: number;
}

/**
 * Calcula el importe total de los productos en el carrito.
 *
 * @param items - Lista de artículos con precio, cantidad y descuento opcional (de 0 a 1).
 * @returns El importe total redondeado a 2 decimales.
 * @throws {Error} Si alguna cantidad es un número negativo ("Cantidad inválida").
 */
export function calcularTotal(items: ItemCarrito[]): number {
  let total = 0;

  for (const item of items) {
    if (item.cantidad < 0) {
      throw new Error("Cantidad inválida");
    }

    const descuento = item.descuento ?? 0;
    const factorDescuento = 1 - descuento;
    const subtotal = item.precio * item.cantidad * factorDescuento;
    total += subtotal;
  }

  return Math.round((total + Number.EPSILON) * 100) / 100;
}
