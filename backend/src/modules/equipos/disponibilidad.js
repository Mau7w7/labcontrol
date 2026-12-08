import { prisma } from '../../lib/prisma.js';
import { hoy } from '../../utils/fechas.js';

/** Estados de solicitud que "comprometen" un equipo en sus fechas. */
export const ESTADOS_QUE_COMPROMETEN = ['AUTORIZADA', 'ENTREGADA'];

/**
 * Busca préstamos que ocupan los equipos dados en el rango [desde, hasta] (RN05).
 * - Una solicitud AUTORIZADA o ENTREGADA ocupa sus fechas.
 * - Un préstamo ENTREGADO y vencido ocupa el equipo hasta que se devuelva,
 *   así que choca con cualquier rango.
 */
export function buscarConflictos(equipoIds, desde, hasta, { excluirSolicitudId, db = prisma } = {}) {
  return db.solicitudEquipo.findMany({
    where: {
      equipoId: { in: equipoIds },
      solicitud: {
        ...(excluirSolicitudId && { id: { not: excluirSolicitudId } }),
        OR: [
          { estado: { in: ESTADOS_QUE_COMPROMETEN }, fechaInicio: { lte: hasta }, fechaFin: { gte: desde } },
          { estado: 'ENTREGADA', fechaFin: { lt: hoy() } },
        ],
      },
    },
    select: {
      equipoId: true,
      solicitud: { select: { id: true, estado: true, fechaInicio: true, fechaFin: true } },
    },
  });
}

/** Un equipo se puede comprometer si no está dañado ni dado de baja. */
export const estadoPrestable = (estado) => estado === 'DISPONIBLE' || estado === 'PRESTADO';
