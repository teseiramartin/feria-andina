import { Alert, Button, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { mensajeApi } from '../../services/erroresApi';

export function EstadoConsulta({ cargando, error, reintentar, vacio, mensaje, children }: {
  cargando: boolean;
  error: unknown;
  reintentar: () => void;
  vacio?: string | undefined;
  mensaje: string;
  children: ReactNode;
}) {
  return (
    <Stack spacing={2} aria-busy={cargando}>
      {cargando && <Typography role="status">Cargando…</Typography>}
      {Boolean(error) && <Alert severity="error" action={
        <Button color="inherit" onClick={reintentar}>Reintentar</Button>
      }>{mensajeApi(error, mensaje)}</Alert>}
      {!cargando && !error && vacio && <Typography role="status" color="text.secondary">{vacio}</Typography>}
      {children}
    </Stack>
  );
}
