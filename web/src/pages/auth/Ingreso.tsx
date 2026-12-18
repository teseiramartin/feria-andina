import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from '@mui/material';
import { navegar } from '../../hooks/useRuta';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { iniciarSesion } from '../../services/sesion.service';
import { guardarSesion } from '../../store/slices/sesionSlice';
import type { Rol } from '../../types/sesion';
import estilos from '../../App.module.css';

export function inicioDeRol(rol: Rol) {
  switch (rol) {
    case 'administrador': return '/admin/dashboard';
    case 'cooperativa': return '/cooperativa/productos';
    case 'consumidor': return '/mis-pedidos';
  }
}

export function Ingreso({ destino, rolRequerido }: { destino?: string; rolRequerido?: Rol }) {
  const despachar = useAppDispatch();
  const expirada = useAppSelector((estado) => estado.sesion.expirada);
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const solicitud = useRef<AbortController | null>(null);

  useEffect(() => () => solicitud.current?.abort(), []);

  async function ingresar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (solicitud.current) return;
    const control = new AbortController();
    solicitud.current = control;
    setEnviando(true);
    setError('');
    setContrasena('');
    try {
      const sesion = await iniciarSesion(correo.trim(), contrasena, control.signal);
      if (control.signal.aborted) return;
      despachar(guardarSesion(sesion));
      const autorizada = !rolRequerido || rolRequerido === sesion.usuario.rol;
      navegar(destino && autorizada ? destino : inicioDeRol(sesion.usuario.rol), true);
    } catch (causa: unknown) {
      if (!control.signal.aborted) setError(causa instanceof Error && !(causa instanceof TypeError)
        ? causa.message : 'No hay conexión con Feria Andina. Intentá de nuevo.');
    } finally {
      solicitud.current = null;
      if (!control.signal.aborted) setEnviando(false);
    }
  }

  return (
    <Container className={estilos.contenido} maxWidth="sm">
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Typography component="h1" variant="h2" sx={{ mb: 2 }}>Ingresar</Typography>
        <Box component="form" onSubmit={ingresar} aria-busy={enviando}>
          <Stack spacing={2}>
            {expirada && <Alert severity="info">Tu sesión venció. Ingresá de nuevo para continuar.</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
            <TextField required type="email" label="Correo" autoComplete="username" value={correo}
              disabled={enviando} onChange={(evento) => setCorreo(evento.target.value)} />
            <TextField required type="password" label="Contraseña" autoComplete="current-password" value={contrasena}
              disabled={enviando} onChange={(evento) => setContrasena(evento.target.value)} />
            <Button type="submit" variant="contained" disabled={enviando}>
              {enviando ? 'Ingresando…' : 'Iniciar sesión'}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Container>
  );
}
