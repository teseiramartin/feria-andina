import express from 'express';
import { manejarError } from './middlewares/error.middleware.js';
import { productosRouter } from './routes/productos.routes.js';
import { pedidosRouter } from './routes/pedidos.routes.js';

export const app = express();
app.disable('x-powered-by');
app.set('query parser', 'extended');
app.use(productosRouter);
app.use(pedidosRouter);
app.use(manejarError);
