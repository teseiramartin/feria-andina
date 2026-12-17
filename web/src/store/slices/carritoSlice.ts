import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Cooperativa } from '../../types/cooperativa';
import { MAXIMO_PRODUCTOS_PEDIDO, type LineaPedido } from '../../types/pedido';
import type { Producto } from '../../types/producto';

interface EstadoCarrito {
  enviando: boolean;
  cooperativa: Cooperativa | null;
  lineas: LineaPedido[];
  borrador: { id: number; usuarioId: number } | null;
}

const inicial: EstadoCarrito = { enviando: false, cooperativa: null, lineas: [], borrador: null };

const carritoSlice = createSlice({
  name: 'carrito',
  initialState: inicial,
  reducers: {
    iniciarEnvio(estado) { estado.enviando = true; },
    finalizarEnvio(estado) { estado.enviando = false; },
    agregarProducto(estado, { payload }: PayloadAction<{ cooperativa: Cooperativa; producto: Producto }>) {
      const { cooperativa, producto } = payload;
      if (estado.enviando || producto.stock < 1 || (estado.cooperativa && estado.cooperativa.id !== cooperativa.id)) return;
      const linea = estado.lineas.find((item) => item.producto.id === producto.id);
      if (linea) {
        if (linea.cantidad >= producto.stock) return;
        linea.producto = producto;
        linea.cantidad += 1;
      } else {
        if (estado.lineas.length >= MAXIMO_PRODUCTOS_PEDIDO) return;
        estado.lineas.push({ producto, cantidad: 1 });
      }
      estado.cooperativa = cooperativa;
      estado.borrador = null;
    },
    editarCantidad(estado, { payload }: PayloadAction<{ productoId: number; cantidad: number }>) {
      if (estado.enviando || !Number.isInteger(payload.cantidad) || payload.cantidad < 0) return;
      const indice = estado.lineas.findIndex(({ producto }) => producto.id === payload.productoId);
      const linea = estado.lineas[indice];
      if (!linea || payload.cantidad > linea.producto.stock || payload.cantidad === linea.cantidad) return;
      if (payload.cantidad === 0) estado.lineas.splice(indice, 1);
      else linea.cantidad = payload.cantidad;
      if (estado.lineas.length === 0) estado.cooperativa = null;
      estado.borrador = null;
    },
    guardarBorrador(estado, { payload }: PayloadAction<NonNullable<EstadoCarrito['borrador']>>) {
      if (estado.lineas.length > 0) estado.borrador = payload;
    },
    sincronizarStock(estado, { payload }: PayloadAction<{ cooperativaId: number; productos: Producto[] }>) {
      if (estado.cooperativa?.id !== payload.cooperativaId) return;
      for (const linea of estado.lineas) {
        const producto = payload.productos.find(({ id }) => id === linea.producto.id);
        if (producto) linea.producto.stock = producto.stock;
      }
    },
    vaciarCarrito: () => inicial,
  },
});

export const seleccionarEnviandoPedido = (estado: { carrito: EstadoCarrito }) => estado.carrito.enviando;
export const seleccionarUnidades = (estado: { carrito: EstadoCarrito }) =>
  estado.carrito.lineas.reduce((total, linea) => total + linea.cantidad, 0);

export const { iniciarEnvio, finalizarEnvio, agregarProducto, editarCantidad, guardarBorrador, sincronizarStock, vaciarCarrito } = carritoSlice.actions;
export default carritoSlice.reducer;
