import { useState } from 'react';
import {
  Button, Container, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { EstadoConsulta } from '../../components/common/EstadoConsulta';
import { formatearImporteExacto, formatearUnidades } from '../../components/common/formatoPrecio';
import { useVentasQuery } from '../../services/feriaApi';
import type { VentaPorProductoMes } from '../../types/cooperativa';
import estilos from '../../App.module.css';

const formatoMes = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function Ventas() {
  const [mes, setMes] = useState('');
  const consulta = useVentasQuery(mes);
  const ventas = consulta.currentData ?? [];
  const porMes = new Map<string, VentaPorProductoMes[]>();
  for (const venta of ventas) {
    const filas = porMes.get(venta.mes);
    if (filas) filas.push(venta);
    else porMes.set(venta.mes, [venta]);
  }

  return (
    <Container className={estilos.contenido}>
      <Stack spacing={2.5}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}>
          <div>
            <Typography component="h1" variant="h2">Ventas</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.75 }}>Pedidos entregados, agrupados por producto y mes.</Typography>
          </div>
          <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <TextField type="month" label="Mes de entrega" size="small" value={mes}
              onChange={(evento) => setMes(evento.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: '1000-01', max: '9999-12' } }} />
            {mes && <Button onClick={() => setMes('')}>Ver todos los meses</Button>}
          </Stack>
        </Stack>
        <EstadoConsulta cargando={consulta.isFetching} error={consulta.error} reintentar={consulta.refetch}
          mensaje="No se pudieron cargar las ventas." vacio={ventas.length === 0
            ? (mes ? 'No hay ventas entregadas para ese mes.' : 'Las ventas aparecerán acá cuando entregues un pedido.') : undefined}>
          <Stack spacing={2.5}>
            {[...porMes].map(([periodo, filas]) => (
              <section key={periodo} aria-labelledby={`ventas-${periodo}`}>
                <Typography component="h2" variant="h3" id={`ventas-${periodo}`}
                  sx={{ mb: 1, '&::first-letter': { textTransform: 'uppercase' } }}>
                  {formatoMes.format(new Date(`${periodo}-15T12:00:00Z`))}
                </Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table aria-labelledby={`ventas-${periodo}`} size="small" sx={{
                    tableLayout: 'fixed', '& th, & td': { overflowWrap: 'anywhere', px: { xs: 1, sm: 2 }, py: 1.25 },
                  }}>
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#EFE9D8' }}>
                        <TableCell scope="col" sx={{ width: { xs: '42%', sm: '56%' } }}>Producto</TableCell>
                        <TableCell scope="col" align="right">Unidades</TableCell>
                        <TableCell scope="col" align="right">Importe</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filas.map((venta) => (
                        <TableRow key={venta.producto_id}>
                          <TableCell component="th" scope="row">{venta.producto}</TableCell>
                          <TableCell align="right">{formatearUnidades(venta.unidades)}</TableCell>
                          <TableCell align="right">{formatearImporteExacto(venta.importe)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </section>
            ))}
          </Stack>
        </EstadoConsulta>
      </Stack>
    </Container>
  );
}
