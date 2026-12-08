import { hoy } from '../../utils/fechas.js';

const persona = { select: { id: true, nombre: true, email: true, matricula: true } };

export const includeSolicitud = {
  alumno: persona,
  docente: persona,
  entregadoPor: { select: { id: true, nombre: true } },
  recibidoPor: { select: { id: true, nombre: true } },
  equipos: {
    include: {
      equipo: {
        select: {
          id: true, codigo: true, nombre: true, estado: true,
          categoria: { select: { nombre: true } },
          laboratorio: { select: { nombre: true } },
        },
      },
    },
  },
};

/** Agrega el campo calculado "atrasada": entregada y con fecha de devolución vencida. */
export const conAtraso = (s) => ({ ...s, atrasada: s.estado === 'ENTREGADA' && s.fechaFin < hoy() });
