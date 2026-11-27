import { describe, it, expect } from "vitest";
import { calcularTotal, ItemCarrito } from "../src/carrito/calcularTotal";

describe("calcularTotal", () => {
  it("debe retornar 0 para un carrito vacío", () => {
    const items: ItemCarrito[] = [];
    const total = calcularTotal(items);
    expect(total).toBe(0);
  });

  it("debe calcular correctamente el total para un producto con descuento", () => {
    const items: ItemCarrito[] = [
      { precio: 100, cantidad: 1, descuento: 0.2 },
    ];
    const total = calcularTotal(items);
    expect(total).toBe(80);
  });

  it("debe lanzar un Error con 'Cantidad inválida' si alguna cantidad es negativa", () => {
    const items: ItemCarrito[] = [
      { precio: 50, cantidad: -1, descuento: 0.1 },
    ];
    expect(() => calcularTotal(items)).toThrow("Cantidad inválida");
  });
});
