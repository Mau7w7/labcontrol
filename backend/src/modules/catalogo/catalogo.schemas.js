import { z } from 'zod';

export const categoriaSchema = z.object({
  nombre: z.string().trim().min(2).max(60),
  descripcion: z.string().trim().max(200).nullish(),
});

export const laboratorioSchema = z.object({
  nombre: z.string().trim().min(2).max(80),
  ubicacion: z.string().trim().max(120).nullish(),
});
