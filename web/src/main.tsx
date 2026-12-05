import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { App } from './App';
import { store } from './store';
import { temaFeria } from './theme/feria';

const contenedor = document.getElementById('root');
if (!contenedor) throw new Error('No se encontró el contenedor de la aplicación');

createRoot(contenedor).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider theme={temaFeria}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </Provider>
  </StrictMode>,
);
