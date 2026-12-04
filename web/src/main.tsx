import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { CssBaseline } from '@mui/material';
import { App } from './App';
import { store } from './store';

const contenedor = document.getElementById('root');
if (!contenedor) throw new Error('No se encontró el contenedor de la aplicación');

createRoot(contenedor).render(
  <StrictMode>
    <Provider store={store}>
      <CssBaseline />
      <App />
    </Provider>
  </StrictMode>,
);
