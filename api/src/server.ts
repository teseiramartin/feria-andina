import { app } from './app.js';
import { obtenerPuerto, validarBaseDatos } from './config/entorno.js';

validarBaseDatos();
const puerto = obtenerPuerto('PORT', 3001);
app.listen(puerto, '127.0.0.1', () => {
  console.info(`Backend del catálogo en http://127.0.0.1:${puerto}`);
});
