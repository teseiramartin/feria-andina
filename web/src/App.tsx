import { Container, Typography } from '@mui/material';
import { Catalogo } from './pages/productos/Catalogo';

/** Pantalla inicial de M3: catálogo de la cooperativa 1, sin carrito ni autenticación. */
export function App() {
  return (
    <Container component="main" maxWidth="lg">
      <Typography component="h1" variant="h3" gutterBottom>Feria Andina</Typography>
      <Typography component="p" variant="subtitle1" gutterBottom>Catálogo de productos de la cooperativa</Typography>
      <Catalogo cooperativaId={1} />
    </Container>
  );
}
