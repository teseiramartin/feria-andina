import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Button, Container, Stack, Typography, useMediaQuery } from '@mui/material';
import { DetallePedido } from './components/common/DetallePedido';
import { BotonCarrito } from './components/layout/BotonCarrito';
import { seleccionarEnviandoPedido, sincronizarStock } from './store/slices/carritoSlice';
import { Encabezado } from './components/layout/Encabezado';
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

const Dashboard = lazy(() => import('./pages/Dashboard').then((pagina) => ({ default: pagina.Dashboard })));

const rutasPrivadas: { ruta: string; etiqueta: string; rol: Rol; pantalla: ReactNode }[] = [
  { ruta: '/admin/dashboard', etiqueta: 'Dashboard', rol: 'administrador', pantalla: <Dashboard /> },
  { ruta: '/mis-pedidos', etiqueta: 'Mis pedidos', rol: 'consumidor', pantalla: <Pedidos /> },
  { ruta: '/cooperativa/productos', etiqueta: 'Mis productos', rol: 'cooperativa', pantalla: <ProductosPropios /> },
  { ruta: '/cooperativa/pedidos', etiqueta: 'Pedidos', rol: 'cooperativa', pantalla: <Pedidos gestionar /> },
  { ruta: '/cooperativa/ventas', etiqueta: 'Ventas', rol: 'cooperativa', pantalla: <Ventas /> },
];

function Pantalla({ ruta, rol, integrado, abrirPedido }: {
  ruta: string; rol: Rol | undefined; integrado: boolean; abrirPedido: () => void;
}) {
  if (ruta === '/') return <Mercado integrado={integrado} abrirPedido={abrirPedido} />;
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
          ? 'comprador' : privada.rol}.</Alert>}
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
  const enviando = useAppSelector(seleccionarEnviandoPedido);
  const hayLineas = useAppSelector((estado) => estado.carrito.lineas.length > 0);
  const catalogo = useAppSelector((estado) => estado.catalogo);
  const amplio = useMediaQuery('(min-width: 70em)');
  const [panel, cambiarPanel] = useState({ ruta, rol, abierto: false });
  const puedeComprar = !rol || rol === 'consumidor';
  const abierto = puedeComprar && panel.abierto;
  const enCatalogo = ruta === '/';
  const integrado = abierto && amplio && enCatalogo;
  const carritoVacioEnCatalogo = enCatalogo && !hayLineas && !abierto;
  // Al volver del ingreso, el mismo carrito se abre únicamente para el comprador.
  if (panel.ruta !== ruta || panel.rol !== rol) {
    const volver = ruta === '/' && rol === 'consumidor' && hayLineas
      && new URLSearchParams(window.location.search).get('pedido') === '1';
    cambiarPanel({ ruta, rol, abierto: volver || (enviando && abierto && rol === panel.rol) });
  }
  function alternarPedido() {
    if (!enviando) cambiarPanel({ ruta, rol, abierto: !abierto });
  }
  function abrirPedido() {
    if (amplio && !abierto && !enviando && rol === 'consumidor') cambiarPanel({ ruta, rol, abierto: true });
  }
  useEffect(() => {
    if (catalogo.estado === 'listo' && catalogo.consulta) {
      despachar(sincronizarStock({ cooperativaId: catalogo.consulta.cooperativaId, productos: catalogo.productos }));
    }
  }, [despachar, catalogo]);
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
      <Encabezado ruta={ruta} rol={rol} opciones={rutasPrivadas.filter((item) => item.rol === rol)}
        saliendo={salida === 'enviando' || enviando} salir={salir}
        carrito={puedeComprar && <BotonCarrito abierto={abierto}
          alternar={carritoVacioEnCatalogo ? undefined : alternarPedido} />} />
      {rol && salida === 'error' && <Alert severity="error">No se pudo cerrar la sesión. Volvé a intentarlo.</Alert>}
      <main id="contenido-principal" ref={principal} tabIndex={-1} className={estilos.principal}>
        <Suspense fallback={<Container className={estilos.contenido}>
          <Typography role="status">Cargando página…</Typography>
        </Container>}>
          <Pantalla key={ruta} ruta={ruta} rol={rol} integrado={integrado} abrirPedido={abrirPedido} />
        </Suspense>
      </main>
      {abierto && <DetallePedido integrado={integrado} enCatalogo={enCatalogo} cerrar={alternarPedido} />}
    </>
  );
}
