import { z } from 'zod';
import { fechaISO } from '../../utils/fechas.js';

export const MAX_EQUIPOS = 3; // RN02
export const MAX_DIAS = 7; // RN02
export const MAX_ACTIVAS = 2; // RN03

export const ESTADOS = ['PENDIENTE', 'AUTORIZADA', 'RECHAZADA', 'CANCELADA', 'ENTREGADA', 'DEVUELTA'];

export const crearSolicitudSchema = z
  .object({
    equipoIds: z
      .array(z.number().int().positive())
      .min(1, 'Selecciona al menos un equipo')
      .max(MAX_EQUIPOS, `Máximo ${MAX_EQUIPOS} equipos por solicitud`)
      .refine((ids) => new Set(ids).size === ids.length, 'Hay equipos repetidos'),
    docenteId: z.number().int().positive(),
    fechaInicio: fechaISO,
    fechaFin: fechaISO,
    motivo: z.string().trim().min(5).max(500),
  })
  .refine((d) => d.fechaFin >= d.fechaInicio, {
    message: 'La fecha de devolución debe ser igual o posterior a la de inicio',
    path: ['fechaFin'],
  });

export const listarSolicitudesQuery = z.object({
  estado: z.enum(ESTADOS).optional(),
  atrasadas: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  alumnoId: z.coerce.number().int().positive().optional(),
  equipoId: z.coerce.number().int().positive().optional(),
});

export const rechazarSchema = z.object({ motivo: z.string().trim().min(5).max(300) });
