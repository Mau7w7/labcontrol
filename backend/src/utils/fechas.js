import { z } from 'zod';

/** Fecha en formato YYYY-MM-DD convertida a Date (medianoche UTC). */
export const fechaISO = z.iso.date().transform((s) => new Date(`${s}T00:00:00.000Z`));

// Zona horaria de la universidad. Define qué día es "hoy" (p. ej. a las 7 p. m. en
// México ya es el día siguiente en UTC, y sin esto se rechazarían préstamos de hoy).
const ZONA = process.env.ZONA_HORARIA || 'America/Mexico_City';
const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' });

/** Hoy (según la zona de la universidad) como Date a medianoche UTC, igual que las fechas de préstamo. */
export function hoy() {
  return new Date(`${formatoDia.format(new Date())}T00:00:00.000Z`);
}

/** Días naturales que abarca un rango (ambos extremos incluidos). */
export function diasEntre(desde, hasta) {
  return Math.round((hasta - desde) / 86_400_000) + 1;
}

export const formatoFecha = (d) => d.toISOString().slice(0, 10);
