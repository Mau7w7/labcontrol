import { z } from 'zod';

const observaciones = z.string().trim().max(500).nullish().transform((v) => v || null);

export const entregaSchema = z.object({ observaciones });

export const devolucionSchema = z.object({
  observaciones,
  equipos: z
    .array(
      z
        .object({
          equipoId: z.number().int().positive(),
          condicion: z.enum(['BUENO', 'DANADO']),
          observaciones,
        })
        // RN10: si se devuelve dañado, hay que describir el daño
        .refine((e) => e.condicion === 'BUENO' || (e.observaciones && e.observaciones.length >= 5), {
          message: 'Describe el daño (mínimo 5 caracteres)',
          path: ['observaciones'],
        }),
    )
    .min(1),
});
