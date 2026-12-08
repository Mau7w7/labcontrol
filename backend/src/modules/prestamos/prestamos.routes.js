import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { validate, idParam } from '../../middlewares/validate.js';
import { entregaSchema, devolucionSchema } from './prestamos.schemas.js';
import * as service from './prestamos.service.js';

const router = Router();
router.use(authenticate, authorize('ENCARGADO', 'ADMIN'));

router.get('/por-entregar', async (req, res) => res.json(await service.porEntregar()));
router.get('/activos', async (req, res) => res.json(await service.activos({ soloAtrasados: req.query.atrasados === 'true' })));

router.post('/:id/entrega', validate({ params: idParam, body: entregaSchema }), async (req, res) =>
  res.json(await service.entregar(req.valid.params.id, req.valid.body, req.usuario)),
);
router.post('/:id/devolucion', validate({ params: idParam, body: devolucionSchema }), async (req, res) =>
  res.json(await service.devolver(req.valid.params.id, req.valid.body, req.usuario)),
);

export default router;
