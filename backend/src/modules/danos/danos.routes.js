import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { validate, idParam } from '../../middlewares/validate.js';
import * as service from './danos.service.js';

const listarQuery = z.object({
  estado: z.enum(['ABIERTO', 'RESUELTO']).optional(),
  equipoId: z.coerce.number().int().positive().optional(),
});
const reportarSchema = z.object({
  equipoId: z.number().int().positive(),
  descripcion: z.string().trim().min(5).max(500),
});
const resolverSchema = z.object({
  resolucion: z.enum(['REPARADO', 'BAJA']),
  notas: z.string().trim().min(3).max(500),
});

const router = Router();
router.use(authenticate, authorize('ENCARGADO', 'ADMIN'));

router.get('/', validate({ query: listarQuery }), async (req, res) => res.json(await service.listar(req.valid.query)));
router.post('/', validate({ body: reportarSchema }), async (req, res) =>
  res.status(201).json(await service.reportar(req.valid.body, req.usuario)),
);
router.post('/:id/resolver', validate({ params: idParam, body: resolverSchema }), async (req, res) =>
  res.json(await service.resolver(req.valid.params.id, req.valid.body, req.usuario)),
);

export default router;
