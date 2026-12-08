import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import authRoutes from './modules/auth/auth.routes.js';
import usuariosRoutes from './modules/usuarios/usuarios.routes.js';
import { categoriasRoutes, laboratoriosRoutes } from './modules/catalogo/catalogo.routes.js';
import equiposRoutes from './modules/equipos/equipos.routes.js';
import solicitudesRoutes from './modules/solicitudes/solicitudes.routes.js';
import prestamosRoutes from './modules/prestamos/prestamos.routes.js';
import danosRoutes from './modules/danos/danos.routes.js';
import historialRoutes from './modules/historial/historial.routes.js';
import panelRoutes from './modules/panel/panel.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());
  if (env.nodeEnv === 'development') app.use(morgan('dev'));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', servicio: 'LabControl API', fecha: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/usuarios', usuariosRoutes);
  app.use('/api/categorias', categoriasRoutes);
  app.use('/api/laboratorios', laboratoriosRoutes);
  app.use('/api/equipos', equiposRoutes);
  app.use('/api/solicitudes', solicitudesRoutes);
  app.use('/api/prestamos', prestamosRoutes);
  app.use('/api/danos', danosRoutes);
  app.use('/api/historial', historialRoutes);
  app.use('/api/panel', panelRoutes);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}
