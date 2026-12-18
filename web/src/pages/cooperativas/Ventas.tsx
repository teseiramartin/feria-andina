import { useState } from 'react';
import {
  Box, Button, Container, IconButton, Paper, Popover, Stack, SvgIcon, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography,
} from '@mui/material';
import { EstadoConsulta } from '../../components/common/EstadoConsulta';
import { formatearImporteExacto, formatearUnidades } from '../../components/common/formatoPrecio';
import { useVentasQuery } from '../../services/feriaApi';
import type { VentaPorProductoMes } from '../../types/cooperativa';
import estilos from '../../App.module.css';

const formatoMes = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

function FiltroMes({ mes, elegir }: { mes: string; elegir: (valor: string) => void }) {
  const [ancla, abrir] = useState<HTMLButtonElement | null>(null);
  const [anio, cambiarAnio] = useState(() => new Date().getFullYear());
  const periodo = mes ? formatoMes.format(new Date(`${mes}-15T12:00:00Z`)) : 'Todos los meses';

  function seleccionar(valor: string) {
    elegir(valor);
    abrir(null);
  }

  return (
    <Stack spacing={0.5} sx={{ flexShrink: 0, width: { sm: '15rem' } }}>
      <Typography id="etiqueta-mes" variant="body2" color="text.secondary">Mes de entrega</Typography>
      <Button variant="outlined" aria-labelledby="etiqueta-mes periodo-ventas" aria-haspopup="dialog"
        aria-expanded={Boolean(ancla)} aria-controls={ancla ? 'selector-mes' : undefined}
        onClick={(evento) => {
          cambiarAnio(mes ? Number(mes.slice(0, 4)) : new Date().getFullYear());
          abrir(evento.currentTarget);
        }}
        startIcon={<SvgIcon sx={{ fill: 'none', stroke: 'currentColor', strokeWidth: 1.75 }}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M7 3v4m10-4v4M3 10h18" strokeLinecap="round" />
        </SvgIcon>}
        endIcon={<SvgIcon><path d="m7 10 5 5 5-5z" /></SvgIcon>}
        sx={{ bgcolor: 'background.paper', borderColor: 'divider', gap: 0.5 }}>
        <Box component="span" id="periodo-ventas" sx={{ flex: 1, textAlign: 'left', '&::first-letter': { textTransform: 'uppercase' } }}>
          {periodo}
        </Box>
      </Button>
      <Popover open={Boolean(ancla)} anchorEl={ancla} onClose={() => abrir(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { id: 'selector-mes', role: 'dialog', 'aria-label': 'Elegir mes de entrega',
          sx: { width: '18rem', p: 1.5, mt: 0.75 } } }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <IconButton aria-label="Año anterior" disabled={anio === 1000} onClick={() => cambiarAnio(anio - 1)}>
            <SvgIcon><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" strokeWidth="2" /></SvgIcon>
          </IconButton>
          <Typography aria-live="polite" sx={{ fontWeight: 700 }}>{anio}</Typography>
          <IconButton aria-label="Año siguiente" disabled={anio === 9999} onClick={() => cambiarAnio(anio + 1)}>
            <SvgIcon><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" /></SvgIcon>
          </IconButton>
        </Stack>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0.5 }}>
          {meses.map((nombre, indice) => {
            const valor = `${anio}-${String(indice + 1).padStart(2, '0')}`;
            return (
              <Button key={nombre} aria-label={`${nombre} de ${anio}`} aria-pressed={mes === valor}
                variant={mes === valor ? 'contained' : 'text'} onClick={() => seleccionar(valor)}>
                {nombre.slice(0, 3)}
              </Button>
            );
          })}
        </Box>
        <Button fullWidth color="secondary" variant={mes ? 'text' : 'contained'} aria-pressed={!mes}
          onClick={() => seleccionar('')} sx={{ mt: 1 }}>Todos los meses</Button>
      </Popover>
    </Stack>
  );
}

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
          <FiltroMes mes={mes} elegir={setMes} />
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
