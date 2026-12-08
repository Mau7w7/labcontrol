import { z } from 'zod';
import { fechaISO } from '../../utils/fechas.js';

const estado = z.enum(['DISPONIBLE', 'PRESTADO', 'DANADO', 'BAJA']);
const textoOpcional = (max) => z.string().trim().max(max).nullish().transform((v) => v || null);

const rangoFechas = (obj) =>
  obj.refine((d) => !d.desde || !d.hasta || d.hasta >= d.desde, {
    message: 'La fecha final debe ser igual o posterior a la inicial',
    path: ['hasta'],
  });

export const listarEquiposQuery = rangoFechas(
  z.object({
    q: z.string().trim().optional(),
    categoriaId: z.coerce.number().int().positive().optional(),
    laboratorioId: z.coerce.number().int().positive().optional(),
    estado: estado.optional(),
    incluirBaja: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    desde: fechaISO.optional(),
    hasta: fechaISO.optional(),
  }),
);

export const disponibilidadQuery = rangoFechas(z.object({ desde: fechaISO, hasta: fechaISO }));

export const crearEquipoSchema = z.object({
  codigo: z.string().trim().toUpperCase().min(2).max(30),
  nombre: z.string().trim().min(2).max(120),
  descripcion: textoOpcional(500),
  marca: textoOpcional(60),
  modelo: textoOpcional(60),
  numeroSerie: textoOpcional(60),
  categoriaId: z.number().int().positive(),
  laboratorioId: z.number().int().positive(),
});

// El estado no se edita directamente: cambia por préstamos, daños o baja (RN13, trazabilidad).
export const actualizarEquipoSchema = crearEquipoSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'No se envió ningún campo para actualizar' });

export const bajaEquipoSchema = z.object({ motivo: z.string().trim().min(3).max(300) });
