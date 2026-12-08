import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

z.config(z.locales.es()); // mensajes de validación en español

/**
 * Valida body, query y/o params con esquemas Zod.
 * Los datos ya validados (y convertidos) quedan en req.valid.{body,query,params}.
 */
export function validate(schemas) {
  return (req, res, next) => {
    req.valid = req.valid ?? {};
    for (const parte of ['params', 'query', 'body']) {
      if (!schemas[parte]) continue;
      const result = schemas[parte].safeParse(req[parte] ?? {});
      if (!result.success) {
        const details = result.error.issues.map((i) => ({ campo: i.path.join('.') || parte, mensaje: i.message }));
        return next(AppError.badRequest('Datos inválidos', details));
      }
      req.valid[parte] = result.data;
    }
    next();
  };
}

// Esquemas reutilizables
export const idParam = z.object({ id: z.coerce.number().int().positive() });
