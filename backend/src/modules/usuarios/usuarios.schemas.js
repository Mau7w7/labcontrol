import { z } from 'zod';

const rol = z.enum(['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN']);
const matricula = z.string().trim().min(3).max(20).nullish().transform((v) => v || null);

export const listarUsuariosQuery = z.object({
  rol: rol.optional(),
  activo: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  q: z.string().trim().optional(),
});

export const crearUsuarioSchema = z.object({
  nombre: z.string().trim().min(3).max(100),
  email: z.email().trim().toLowerCase(),
  matricula,
  password: z.string().min(8).max(72),
  rol,
});

export const actualizarUsuarioSchema = z
  .object({
    nombre: z.string().trim().min(3).max(100),
    email: z.email().trim().toLowerCase(),
    matricula,
    password: z.string().min(8).max(72),
    rol,
    activo: z.boolean(),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'No se envió ningún campo para actualizar' });
