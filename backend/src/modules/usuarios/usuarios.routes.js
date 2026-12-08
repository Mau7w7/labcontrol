import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { validate, idParam } from '../../middlewares/validate.js';
import { listarUsuariosQuery, crearUsuarioSchema, actualizarUsuarioSchema } from './usuarios.schemas.js';
import * as ctrl from './usuarios.controller.js';

const router = Router();
router.use(authenticate);

// Cualquier usuario autenticado puede ver la lista de docentes (para elegir quién autoriza).
router.get('/docentes', ctrl.listarDocentes);

// El resto del módulo es exclusivo del administrador.
router.use(authorize('ADMIN'));
router.get('/', validate({ query: listarUsuariosQuery }), ctrl.listar);
router.get('/:id', validate({ params: idParam }), ctrl.obtener);
router.post('/', validate({ body: crearUsuarioSchema }), ctrl.crear);
router.patch('/:id', validate({ params: idParam, body: actualizarUsuarioSchema }), ctrl.actualizar);

export default router;
