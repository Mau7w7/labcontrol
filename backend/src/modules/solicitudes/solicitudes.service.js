import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { registrarMovimiento } from '../../utils/historial.js';
import { hoy, diasEntre, formatoFecha } from '../../utils/fechas.js';
import { buscarConflictos, estadoPrestable } from '../equipos/disponibilidad.js';
import { includeSolicitud, conAtraso } from './solicitudes.include.js';
import { MAX_DIAS, MAX_ACTIVAS } from './solicitudes.schemas.js';

/** Verifica que los equipos existan, se puedan prestar y estén libres en las fechas (RN05, RN07, RN11). */
async function verificarEquipos(db, equipoIds, desde, hasta, excluirSolicitudId) {
  const equipos = await db.equipo.findMany({ where: { id: { in: equipoIds } } });
  if (equipos.length !== equipoIds.length) throw AppError.badRequest('Uno o más equipos no existen');

  const noPrestables = equipos.filter((e) => !estadoPrestable(e.estado));
  if (noPrestables.length) {
    throw AppError.conflict(
      `No se pueden prestar: ${noPrestables.map((e) => `${e.codigo} (${e.estado})`).join(', ')}`,
    );
  }

  const conflictos = await buscarConflictos(equipoIds, desde, hasta, { excluirSolicitudId, db });
  if (conflictos.length) {
    const codigos = [...new Set(conflictos.map((c) => equipos.find((e) => e.id === c.equipoId).codigo))];
    throw AppError.conflict(`Equipos no disponibles en esas fechas: ${codigos.join(', ')}`, conflictos);
  }
  return equipos;
}

export async function crear({ equipoIds, docenteId, fechaInicio, fechaFin, motivo }, alumno) {
  // RN02: fechas y duración
  if (fechaInicio < hoy()) throw AppError.badRequest('La fecha de inicio no puede estar en el pasado');
  if (diasEntre(fechaInicio, fechaFin) > MAX_DIAS) {
    throw AppError.badRequest(`El préstamo puede durar como máximo ${MAX_DIAS} días`);
  }

  const docente = await prisma.usuario.findUnique({ where: { id: docenteId } });
  if (!docente || docente.rol !== 'DOCENTE' || !docente.activo) {
    throw AppError.badRequest('El docente seleccionado no es válido');
  }

  // RN04: préstamo vencido sin devolver
  const vencidos = await prisma.solicitud.count({
    where: { alumnoId: alumno.id, estado: 'ENTREGADA', fechaFin: { lt: hoy() } },
  });
  if (vencidos) throw AppError.conflict('Tienes un préstamo vencido. Devuélvelo antes de solicitar otro.');

  // RN03: máximo de solicitudes activas
  const activas = await prisma.solicitud.count({
    where: { alumnoId: alumno.id, estado: { in: ['PENDIENTE', 'AUTORIZADA', 'ENTREGADA'] } },
  });
  if (activas >= MAX_ACTIVAS) {
    throw AppError.conflict(`Ya tienes ${activas} solicitudes activas; el máximo es ${MAX_ACTIVAS}`);
  }

  const equipos = await verificarEquipos(prisma, equipoIds, fechaInicio, fechaFin);

  return prisma.$transaction(async (tx) => {
    const solicitud = await tx.solicitud.create({
      data: {
        alumnoId: alumno.id, docenteId, fechaInicio, fechaFin, motivo,
        equipos: { create: equipoIds.map((equipoId) => ({ equipoId })) },
      },
      include: includeSolicitud,
    });
    await registrarMovimiento(tx, {
      tipo: 'SOLICITUD_CREADA',
      descripcion: `Solicitud #${solicitud.id} creada por ${alumno.nombre}: ${equipos.map((e) => e.codigo).join(', ')} del ${formatoFecha(fechaInicio)} al ${formatoFecha(fechaFin)}`,
      usuarioId: alumno.id,
      solicitudId: solicitud.id,
    });
    return conAtraso(solicitud);
  });
}

/** Lista según el rol (RN: el alumno solo ve las suyas, el docente solo las dirigidas a él). */
export async function listar({ estado, atrasadas, alumnoId, equipoId }, usuario) {
  const where = { estado };
  if (usuario.rol === 'ALUMNO') where.alumnoId = usuario.id;
  else if (usuario.rol === 'DOCENTE') where.docenteId = usuario.id;
  else if (alumnoId) where.alumnoId = alumnoId;

  if (atrasadas) Object.assign(where, { estado: 'ENTREGADA', fechaFin: { lt: hoy() } });
  if (equipoId) where.equipos = { some: { equipoId } };

  const solicitudes = await prisma.solicitud.findMany({
    where,
    include: includeSolicitud,
    orderBy: [{ creadoEn: 'desc' }],
  });
  return solicitudes.map(conAtraso);
}

/** Obtiene una solicitud verificando que el usuario tenga derecho a verla. */
export async function obtener(id, usuario) {
  const solicitud = await prisma.solicitud.findUnique({
    where: { id },
    include: {
      ...includeSolicitud,
      // Seguimiento de la solicitud para quien tiene derecho a verla
      movimientos: {
        select: { id: true, tipo: true, descripcion: true, creadoEn: true, usuario: { select: { nombre: true, rol: true } } },
        orderBy: { id: 'asc' },
      },
    },
  });
  if (!solicitud) throw AppError.notFound('Solicitud no encontrada');
  if (usuario.rol === 'ALUMNO' && solicitud.alumnoId !== usuario.id) throw AppError.forbidden('Esta solicitud no es tuya');
  if (usuario.rol === 'DOCENTE' && solicitud.docenteId !== usuario.id) {
    throw AppError.forbidden('Esta solicitud no está dirigida a ti');
  }
  return conAtraso(solicitud);
}

// RN12: el alumno cancela solo las suyas y solo antes de la entrega.
export async function cancelar(id, alumno) {
  const solicitud = await obtener(id, alumno);
  if (!['PENDIENTE', 'AUTORIZADA'].includes(solicitud.estado)) {
    throw AppError.conflict(`No se puede cancelar una solicitud ${solicitud.estado}`);
  }
  return prisma.$transaction(async (tx) => {
    const actualizada = await tx.solicitud.update({ where: { id }, data: { estado: 'CANCELADA' }, include: includeSolicitud });
    await registrarMovimiento(tx, {
      tipo: 'SOLICITUD_CANCELADA', descripcion: `Solicitud #${id} cancelada por el alumno`, usuarioId: alumno.id, solicitudId: id,
    });
    return conAtraso(actualizada);
  });
}

/** RN06: solo el docente asignado y solo si está pendiente. */
async function obtenerParaResolver(id, docente) {
  const solicitud = await obtener(id, docente);
  if (solicitud.estado !== 'PENDIENTE') {
    throw AppError.conflict(`La solicitud ya fue resuelta (estado ${solicitud.estado})`);
  }
  return solicitud;
}

export async function autorizar(id, docente) {
  const solicitud = await obtenerParaResolver(id, docente);
  return prisma.$transaction(async (tx) => {
    // RN07: se vuelve a verificar la disponibilidad dentro de la transacción
    await verificarEquipos(tx, solicitud.equipos.map((e) => e.equipoId), solicitud.fechaInicio, solicitud.fechaFin, id);
    const actualizada = await tx.solicitud.update({
      where: { id },
      data: { estado: 'AUTORIZADA', fechaResolucion: new Date() },
      include: includeSolicitud,
    });
    await registrarMovimiento(tx, {
      tipo: 'SOLICITUD_AUTORIZADA', descripcion: `Solicitud #${id} autorizada por ${docente.nombre}`, usuarioId: docente.id, solicitudId: id,
    });
    return conAtraso(actualizada);
  });
}

export async function rechazar(id, { motivo }, docente) {
  await obtenerParaResolver(id, docente);
  return prisma.$transaction(async (tx) => {
    const actualizada = await tx.solicitud.update({
      where: { id },
      data: { estado: 'RECHAZADA', motivoRechazo: motivo, fechaResolucion: new Date() },
      include: includeSolicitud,
    });
    await registrarMovimiento(tx, {
      tipo: 'SOLICITUD_RECHAZADA', descripcion: `Solicitud #${id} rechazada por ${docente.nombre}: ${motivo}`, usuarioId: docente.id, solicitudId: id,
    });
    return conAtraso(actualizada);
  });
}
