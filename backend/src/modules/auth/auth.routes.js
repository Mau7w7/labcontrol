import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { authenticate } from '../../middlewares/auth.js';
import { registroSchema, loginSchema } from './auth.schemas.js';
import * as ctrl from './auth.controller.js';

const router = Router();

router.post('/registro', validate({ body: registroSchema }), ctrl.registrar);
router.post('/login', validate({ body: loginSchema }), ctrl.login);
router.get('/me', authenticate, ctrl.me);

export default router;
