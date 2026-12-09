import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TarjetaProducto } from '../src/components/common/TarjetaProducto';
import estilos from '../src/components/common/TarjetaProducto.module.css';
import type { Producto } from '../src/types/producto';

const producto: Producto = { id: 1, nombre: 'Poncho de llama', precio: 1500.5, stock: 4 };

describe('TarjetaProducto', () => {
  it('muestra el nombre como encabezado, precio en pesos y stock disponible', () => {
    render(<TarjetaProducto producto={producto} />);
    expect(screen.getByRole('heading', { name: 'Poncho de llama', level: 2 })).toBeTruthy();
    expect(screen.getByText(/\$\s*1\.500,50/)).toBeTruthy();
    expect(Array.from(screen.getByText('Stock disponible: 4').classList)).toContain(estilos.disponible);
    expect(screen.queryByText('Sin stock')).toBeNull();
  });

  it('conserva el precio visible cuando el stock es cero', () => {
    render(<TarjetaProducto producto={{ ...producto, stock: 0 }} />);
    expect(screen.getByRole('heading', { name: 'Poncho de llama' })).toBeTruthy();
    expect(Array.from(screen.getByText('Sin stock').classList)).toContain(estilos.agotado);
    expect(screen.getByText(/\$\s*1\.500,50/)).toBeTruthy();
    expect(screen.queryByText(/Stock disponible:/)).toBeNull();
  });

  it('muestra un precio cero sin tratarlo como dato ausente', () => {
    render(<TarjetaProducto producto={{ ...producto, precio: 0 }} />);
    expect(screen.getByText(/\$\s*0,00/)).toBeTruthy();
  });
});
