import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { validate, idParam } from '../../middlewares/validate.js';
import {
  listarEquiposQuery, disponibilidadQuery, crearEquipoSchema, actualizarEquipoSchema, bajaEquipoSchema,
} from './equipos.schemas.js';
import * as ctrl from './equipos.controller.js';

const router = Router();
router.use(authenticate);

// Catálogo y disponibilidad: todos los roles
router.get('/', validate({ query: listarEquiposQuery }), ctrl.listar);
router.get('/:id', validate({ params: idParam }), ctrl.obtener);
router.get('/:id/disponibilidad', validate({ params: idParam, query: disponibilidadQuery }), ctrl.disponibilidad);

// Inventario: solo administrador
router.post('/', authorize('ADMIN'), validate({ body: crearEquipoSchema }), ctrl.crear);
router.patch('/:id', authorize('ADMIN'), validate({ params: idParam, body: actualizarEquipoSchema }), ctrl.actualizar);
router.post('/:id/baja', authorize('ADMIN'), validate({ params: idParam, body: bajaEquipoSchema }), ctrl.darDeBaja);

export default router;
