import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { registrarMovimiento } from '../../utils/historial.js';

const include = {
  equipo: { select: { id: true, codigo: true, nombre: true, estado: true } },
  reportadoPor: { select: { id: true, nombre: true } },
  resueltoPor: { select: { id: true, nombre: true } },
  solicitud: { select: { id: true, alumno: { select: { id: true, nombre: true, matricula: true } } } },
};

export function listar({ estado, equipoId }) {
  return prisma.reporteDano.findMany({
    where: { estado, equipoId },
    include,
    orderBy: [{ estado: 'asc' }, { creadoEn: 'desc' }],
  });
}

/**
 * Reporta un daño de un equipo que está en el laboratorio.
 * (Los daños de equipos prestados se registran al recibirlos, en la devolución.)
 */
export async function reportar({ equipoId, descripcion }, usuario) {
  const equipo = await prisma.equipo.findUnique({ where: { id: equipoId } });
  if (!equipo) throw AppError.notFound('Equipo no encontrado');
  if (equipo.estado === 'PRESTADO') {
    throw AppError.conflict('El equipo está prestado: registra el daño al recibirlo en la devolución');
  }
  if (equipo.estado === 'DANADO') throw AppError.conflict('El equipo ya tiene un reporte de daño abierto');
  if (equipo.estado === 'BAJA') throw AppError.conflict('El equipo está dado de baja');

  return prisma.$transaction(async (tx) => {
    await tx.equipo.update({ where: { id: equipoId }, data: { estado: 'DANADO' } });
    const reporte = await tx.reporteDano.create({ data: { equipoId, descripcion, reportadoPorId: usuario.id }, include });
    await registrarMovimiento(tx, {
      tipo: 'DANO_REPORTADO', descripcion: `Daño reportado en ${equipo.codigo}: ${descripcion}`, usuarioId: usuario.id, equipoId,
    });
    return reporte;
  });
}

// RN11: reparado → DISPONIBLE; irreparable → BAJA.
export async function resolver(id, { resolucion, notas }, usuario) {
  const reporte = await prisma.reporteDano.findUnique({ where: { id }, include });
  if (!reporte) throw AppError.notFound('Reporte no encontrado');
  if (reporte.estado === 'RESUELTO') throw AppError.conflict('El reporte ya fue resuelto');

  return prisma.$transaction(async (tx) => {
    const actualizado = await tx.reporteDano.update({
      where: { id },
      data: { estado: 'RESUELTO', resolucion, notasResolucion: notas, resueltoPorId: usuario.id, fechaResolucion: new Date() },
      include,
    });
    // Solo se libera el equipo si no quedan otros reportes abiertos sobre él
    const abiertos = await tx.reporteDano.count({ where: { equipoId: reporte.equipoId, estado: 'ABIERTO' } });
    if (resolucion === 'BAJA') {
      await tx.equipo.update({ where: { id: reporte.equipoId }, data: { estado: 'BAJA' } });
    } else if (abiertos === 0 && reporte.equipo.estado === 'DANADO') {
      await tx.equipo.update({ where: { id: reporte.equipoId }, data: { estado: 'DISPONIBLE' } });
    }
    await registrarMovimiento(tx, {
      tipo: 'DANO_RESUELTO',
      descripcion: `Reporte #${id} de ${reporte.equipo.codigo} resuelto: ${resolucion === 'BAJA' ? 'equipo dado de baja' : 'equipo reparado'}. ${notas}`,
      usuarioId: usuario.id,
      equipoId: reporte.equipoId,
    });
    return { ...actualizado, equipo: await tx.equipo.findUnique({ where: { id: reporte.equipoId }, select: include.equipo.select }) };
  });
}
