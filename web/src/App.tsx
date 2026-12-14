import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Button, Container, Stack, Typography } from '@mui/material';
import { Enlace } from './components/common/Enlace';
import { useAppDispatch } from './hooks/useAppDispatch';
import { useAppSelector } from './hooks/useAppSelector';
import { navegar, useRuta } from './hooks/useRuta';
import { Ingreso, inicioDeRol } from './pages/auth/Ingreso';
import { Mercado } from './pages/productos/Mercado';
import { finalizarSesion, recuperarSesion } from './services/sesion.service';
import { cerrarSesion, expirarSesion, guardarSesion } from './store/slices/sesionSlice';
import type { Rol } from './types/sesion';
import estilos from './App.module.css';

const ProductosPropios = lazy(() => import('./pages/cooperativas/ProductosPropios')
  .then((pagina) => ({ default: pagina.ProductosPropios })));
const Ventas = lazy(() => import('./pages/cooperativas/Ventas').then((pagina) => ({ default: pagina.Ventas })));
const Pedidos = lazy(() => import('./pages/pedidos/Pedidos').then((pagina) => ({ default: pagina.Pedidos })));

const rutasPrivadas: { ruta: string; etiqueta: string; rol: Rol; pantalla: ReactNode }[] = [
  { ruta: '/mis-pedidos', etiqueta: 'Mis pedidos', rol: 'consumidor', pantalla: <Pedidos /> },
  { ruta: '/cooperativa/productos', etiqueta: 'Mis productos', rol: 'cooperativa', pantalla: <ProductosPropios /> },
  { ruta: '/cooperativa/pedidos', etiqueta: 'Pedidos', rol: 'cooperativa', pantalla: <Pedidos gestionar /> },
  { ruta: '/cooperativa/ventas', etiqueta: 'Ventas', rol: 'cooperativa', pantalla: <Ventas /> },
];

function Pantalla({ ruta, rol }: { ruta: string; rol: Rol | undefined }) {
  if (ruta === '/') return <Mercado />;
  if (ruta === '/ingresar' && !rol) {
    const volverAlPedido = new URLSearchParams(window.location.search).get('volver') === 'pedido';
    return volverAlPedido ? <Ingreso destino="/?pedido=1" rolRequerido="consumidor" /> : <Ingreso />;
  }

  const privada = rutasPrivadas.find((item) => item.ruta === ruta);
  if (privada && !rol) return <Ingreso destino={privada.ruta} rolRequerido={privada.rol} />;
  if (privada && rol === privada.rol) return privada.pantalla;

  return (
    <Container className={estilos.contenido}>
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Typography component="h1" variant="h2">
          {privada ? 'Página reservada' : ruta === '/ingresar' ? 'Tu sesión está activa' : 'Página no encontrada'}
        </Typography>
        {privada && <Alert severity="info">Esta sección requiere una cuenta de {privada.rol === 'consumidor'
          ? 'comprador' : 'cooperativa'}.</Alert>}
        <Button component={Enlace} href={rol ? inicioDeRol(rol) : '/'} variant="contained">
          {rol ? 'Ir a mi cuenta' : 'Volver al catálogo'}
        </Button>
      </Stack>
    </Container>
  );
}

export function App() {
  const despachar = useAppDispatch();
  const sesion = useAppSelector((estado) => estado.sesion.actual);
  const [inicio, setInicio] = useState<'verificando' | 'listo' | 'error'>(sesion ? 'listo' : 'verificando');
  const [salida, setSalida] = useState<'inactiva' | 'enviando' | 'error'>('inactiva');
  const rol = sesion?.usuario.rol;
  const ruta = useRuta();
  const anterior = useRef(ruta);
  const principal = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (inicio !== 'verificando') return;
    const control = new AbortController();
    // StrictMode desmonta el primer efecto antes de ejecutar las microtareas.
    queueMicrotask(async () => {
      if (control.signal.aborted) return;
      try {
        const actual = await recuperarSesion(control.signal);
        if (control.signal.aborted) return;
        if (actual) despachar(guardarSesion(actual));
        setInicio('listo');
      } catch {
        if (!control.signal.aborted) setInicio('error');
      }
    });
    return () => control.abort();
  }, [despachar, inicio]);

  useEffect(() => {
    if (!sesion) return;
    const temporizador = window.setTimeout(() => despachar(expirarSesion()), Math.max(0, sesion.venceEn - Date.now()));
    return () => window.clearTimeout(temporizador);
  }, [despachar, sesion]);

  useEffect(() => {
    const nombre = rutasPrivadas.find((item) => item.ruta === ruta)?.etiqueta ?? (ruta === '/ingresar' ? 'Ingresar' : 'Catálogo');
    document.title = `${nombre} | Feria Andina`;
    if (anterior.current !== ruta) {
      anterior.current = ruta;
      principal.current?.focus();
    }
  }, [ruta]);

  async function salir() {
    setSalida('enviando');
    try {
      await finalizarSesion();
      despachar(cerrarSesion());
      navegar('/', true);
      setSalida('inactiva');
    } catch {
      setSalida('error');
    }
  }

  if (inicio === 'verificando') return <Typography role="status">Verificando sesión…</Typography>;
  if (inicio === 'error') return (
    <Alert severity="error" action={<Button onClick={() => setInicio('verificando')}>Reintentar</Button>}>
      No se pudo verificar tu sesión.
    </Alert>
  );

  return (
    <>
      <a href="#contenido-principal" className={estilos.salto}>Saltar al contenido</a>
      <header className={estilos.encabezado}>
        <Container className={estilos.encabezadoInterior}>
          <Enlace href="/" className={estilos.marca}>Feria Andina</Enlace>
          <nav className={estilos.navegacion} aria-label="Navegación principal">
            {rol && <Button component={Enlace} href="/" aria-current={ruta === '/' ? 'page' : undefined}>Catálogo</Button>}
            {rutasPrivadas.filter((item) => item.rol === rol).map((item) => (
              <Button key={item.ruta} component={Enlace} href={item.ruta}
                aria-current={ruta === item.ruta ? 'page' : undefined} variant={ruta === item.ruta ? 'outlined' : 'text'}>
                {item.etiqueta}
              </Button>
            ))}
            {rol ? <Button disabled={salida === 'enviando'} onClick={salir} color="secondary">Cerrar sesión</Button>
              : <Button component={Enlace} href="/ingresar" variant={ruta === '/ingresar' ? 'text' : 'outlined'}>Ingresar</Button>}
          </nav>
        </Container>
      </header>
      {rol && salida === 'error' && <Alert severity="error">No se pudo cerrar la sesión. Volvé a intentarlo.</Alert>}
      <main id="contenido-principal" ref={principal} tabIndex={-1} className={estilos.principal}>
        <Suspense fallback={<Container className={estilos.contenido}>
          <Typography role="status">Cargando página…</Typography>
        </Container>}>
          <Pantalla key={ruta} ruta={ruta} rol={rol} />
        </Suspense>
      </main>
    </>
  );
}
