import { z } from 'zod';

/** Fecha en formato YYYY-MM-DD convertida a Date (medianoche UTC). */
export const fechaISO = z.iso.date().transform((s) => new Date(`${s}T00:00:00.000Z`));

/** Hoy a medianoche UTC (las fechas de préstamo son días completos). */
export function hoy() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/** Días naturales que abarca un rango (ambos extremos incluidos). */
export function diasEntre(desde, hasta) {
  return Math.round((hasta - desde) / 86_400_000) + 1;
}

export const formatoFecha = (d) => d.toISOString().slice(0, 10);
