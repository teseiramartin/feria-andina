export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

export interface ConsultaCatalogo {
  cooperativaId: number;
  pagina: number;
}

export interface ProductoPropio extends Producto {
  activo: boolean;
}

export type DatosProducto = Pick<Producto, 'nombre' | 'precio' | 'stock'>;

export interface EdicionProducto extends DatosProducto {
  stockEsperado: number;
}

export const PRODUCTOS_POR_PAGINA = 20;
