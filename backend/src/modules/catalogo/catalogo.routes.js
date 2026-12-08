import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { validate, idParam } from '../../middlewares/validate.js';
import { categoriaSchema, laboratorioSchema } from './catalogo.schemas.js';
import { categorias, laboratorios } from './catalogo.service.js';

/** Rutas CRUD para un catálogo simple. Lectura: todos; escritura: ADMIN. */
function crearRouter(servicio, schema) {
  const router = Router();
  router.use(authenticate);
  router.get('/', async (req, res) => res.json(await servicio.listar()));
  router.post('/', authorize('ADMIN'), validate({ body: schema }), async (req, res) =>
    res.status(201).json(await servicio.crear(req.valid.body)),
  );
  router.patch('/:id', authorize('ADMIN'), validate({ params: idParam, body: schema.partial() }), async (req, res) =>
    res.json(await servicio.actualizar(req.valid.params.id, req.valid.body)),
  );
  router.delete('/:id', authorize('ADMIN'), validate({ params: idParam }), async (req, res) => {
    await servicio.eliminar(req.valid.params.id);
    res.status(204).end();
  });
  return router;
}

export const categoriasRoutes = crearRouter(categorias, categoriaSchema);
export const laboratoriosRoutes = crearRouter(laboratorios, laboratorioSchema);
