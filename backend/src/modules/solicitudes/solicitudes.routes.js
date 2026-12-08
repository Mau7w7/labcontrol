import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { validate, idParam } from '../../middlewares/validate.js';
import { crearSolicitudSchema, listarSolicitudesQuery, rechazarSchema } from './solicitudes.schemas.js';
import * as ctrl from './solicitudes.controller.js';

const router = Router();
router.use(authenticate);

router.get('/', validate({ query: listarSolicitudesQuery }), ctrl.listar);
router.get('/:id', validate({ params: idParam }), ctrl.obtener);
router.post('/', authorize('ALUMNO'), validate({ body: crearSolicitudSchema }), ctrl.crear); // RN01
router.post('/:id/cancelar', authorize('ALUMNO'), validate({ params: idParam }), ctrl.cancelar);
router.post('/:id/autorizar', authorize('DOCENTE'), validate({ params: idParam }), ctrl.autorizar);
router.post('/:id/rechazar', authorize('DOCENTE'), validate({ params: idParam, body: rechazarSchema }), ctrl.rechazar);

export default router;
