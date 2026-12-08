import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { prisma } from '../../lib/prisma.js';
import { fechaISO } from '../../utils/fechas.js';

const TIPOS = [
  'EQUIPO_ALTA', 'EQUIPO_EDICION', 'EQUIPO_BAJA', 'SOLICITUD_CREADA', 'SOLICITUD_AUTORIZADA', 'SOLICITUD_RECHAZADA',
  'SOLICITUD_CANCELADA', 'ENTREGA', 'DEVOLUCION', 'DANO_REPORTADO', 'DANO_RESUELTO',
];

const query = z.object({
  equipoId: z.coerce.number().int().positive().optional(),
  solicitudId: z.coerce.number().int().positive().optional(),
  usuarioId: z.coerce.number().int().positive().optional(),
  tipo: z.enum(TIPOS).optional(),
  desde: fechaISO.optional(),
  hasta: fechaISO.optional(),
  limite: z.coerce.number().int().min(1).max(500).default(100),
});

// RN14: el historial es de solo lectura. Este módulo no expone POST, PATCH ni DELETE.
const router = Router();
router.use(authenticate, authorize('ENCARGADO', 'ADMIN'));

router.get('/', validate({ query }), async (req, res) => {
  const { equipoId, solicitudId, usuarioId, tipo, desde, hasta, limite } = req.valid.query;
  const hastaFin = hasta && new Date(hasta.getTime() + 86_400_000); // incluye todo el día final
  const movimientos = await prisma.movimiento.findMany({
    where: {
      equipoId, solicitudId, usuarioId, tipo,
      ...((desde || hastaFin) && { creadoEn: { gte: desde, lt: hastaFin } }),
    },
    include: {
      usuario: { select: { id: true, nombre: true, rol: true } },
      equipo: { select: { id: true, codigo: true, nombre: true } },
    },
    orderBy: [{ creadoEn: 'desc' }, { id: 'desc' }],
    take: limite,
  });
  res.json(movimientos);
});

export default router;
