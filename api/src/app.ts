import express from 'express';
import { protegerCsrf } from './middlewares/csrf.middleware.js';
import { manejarError } from './middlewares/error.middleware.js';
import { productosRouter } from './routes/productos.routes.js';
import { pedidosRouter } from './routes/pedidos.routes.js';
import { cooperativasRouter } from './routes/cooperativas.routes.js';
import { autenticacionRouter } from './routes/autenticacion.routes.js';
import { ventasRouter } from './routes/ventas.routes.js';

export const app = express();
app.disable('x-powered-by');
app.set('query parser', 'extended');
app.use(protegerCsrf);
app.use(productosRouter);
app.use(cooperativasRouter);
app.use(autenticacionRouter);
app.use(pedidosRouter);
app.use(ventasRouter);
app.use(manejarError);
