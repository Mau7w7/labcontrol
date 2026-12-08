import { z } from 'zod';

export const registroSchema = z.object({
  nombre: z.string().trim().min(3).max(100),
  email: z.email().trim().toLowerCase(),
  matricula: z.string().trim().min(3).max(20),
  password: z.string().min(8).max(72),
});

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});
