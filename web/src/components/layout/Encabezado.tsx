import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Button, Container, Drawer, IconButton, Stack, SvgIcon, Typography, useMediaQuery } from '@mui/material';
import { useAppSelector } from '../../hooks/useAppSelector';
import { Enlace } from '../common/Enlace';
import type { Rol } from '../../types/sesion';
import estilos from './Encabezado.module.css';

interface Props {
  ruta: string;
  rol: Rol | undefined;
  opciones: { ruta: string; etiqueta: string }[];
  carrito: ReactNode;
  saliendo: boolean;
  salir: () => void;
}

export function Encabezado(props: Props) {
  const compacto = useMediaQuery('(max-width: 959px)');
  const encabezado = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const nodo = encabezado.current;
    if (!nodo || typeof ResizeObserver === 'undefined') return;
    const raiz = document.documentElement.style;
    const medir = () => raiz.setProperty('--alto-encabezado', nodo.offsetHeight + 'px');
    const observador = new ResizeObserver(medir);
    medir();
    observador.observe(nodo);
    return () => {
      observador.disconnect();
      raiz.removeProperty('--alto-encabezado');
    };
  }, []);

  return (
    <header ref={encabezado} className={estilos.encabezado}>
      <Container className={estilos.interior}>
        {compacto && <MenuMovil key={props.ruta + props.rol} {...props} />}
        <Enlace href="/" className={estilos.marca}>Feria Andina</Enlace>
        {!compacto && <Navegacion {...props} />}
        {props.carrito}
      </Container>
    </header>
  );
}

function Navegacion({ ruta, rol, opciones, saliendo, salir, cerrar }: Props & { cerrar?: () => void }) {
  const nombre = useAppSelector((estado) => estado.sesion.actual?.usuario.nombre);
  return (
    <nav className={cerrar ? estilos.vertical : estilos.horizontal} aria-label="Navegación principal">
      {nombre && <span className={estilos.cuenta} title={nombre}>{nombre}</span>}
      {(rol || cerrar) && <Button component={Enlace} href="/" onClick={cerrar}
        aria-current={ruta === '/' ? 'page' : undefined}>Catálogo</Button>}
      {opciones.map((item) => (
        <Button key={item.ruta} component={Enlace} href={item.ruta} onClick={cerrar}
          aria-current={ruta === item.ruta ? 'page' : undefined}>
          {item.etiqueta}
        </Button>
      ))}
      {rol ? <Button disabled={saliendo} onClick={() => { cerrar?.(); salir(); }} color="secondary">Cerrar sesión</Button>
        : <Button component={Enlace} href="/ingresar" onClick={cerrar}
          variant={ruta === '/ingresar' ? 'text' : 'outlined'}>Ingresar</Button>}
    </nav>
  );
}

function MenuMovil(props: Props) {
  const [abierto, abrir] = useState(false);
  const cerrar = () => abrir(false);
  const reducido = useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <>
      <IconButton aria-label="Abrir menú" aria-expanded={abierto} aria-haspopup="dialog"
        aria-controls={abierto ? 'menu-movil' : undefined} color="primary" onClick={() => abrir(true)}>
        <SvgIcon><path d="M3 5h18v2H3zm0 6h18v2H3zm0 6h18v2H3z" /></SvgIcon>
      </IconButton>
      <Drawer open={abierto} anchor="left" onClose={cerrar} transitionDuration={reducido ? 0 : undefined}
        slotProps={{ paper: { id: 'menu-movil', 'aria-label': 'Menú de Feria Andina',
          sx: { width: 'min(88vw, 21rem)', p: 2 } } }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography className={estilos.marca}>Feria Andina</Typography>
          <IconButton aria-label="Cerrar menú" onClick={cerrar}>
            <SvgIcon><path d="M5 5l14 14M5 19L19 5" stroke="currentColor" strokeWidth="2" /></SvgIcon>
          </IconButton>
        </Stack>
        <Navegacion {...props} cerrar={cerrar} />
      </Drawer>
    </>
  );
}
