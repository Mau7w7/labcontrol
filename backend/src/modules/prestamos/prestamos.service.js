import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { registrarMovimiento } from '../../utils/historial.js';
import { hoy } from '../../utils/fechas.js';
import { includeSolicitud, conAtraso } from '../solicitudes/solicitudes.include.js';

const orden = [{ fechaInicio: 'asc' }, { id: 'asc' }];

export async function porEntregar() {
  const lista = await prisma.solicitud.findMany({ where: { estado: 'AUTORIZADA' }, include: includeSolicitud, orderBy: orden });
  return lista.map(conAtraso);
}

export async function activos({ soloAtrasados } = {}) {
  const lista = await prisma.solicitud.findMany({
    where: { estado: 'ENTREGADA', ...(soloAtrasados && { fechaFin: { lt: hoy() } }) },
    include: includeSolicitud,
    orderBy: [{ fechaFin: 'asc' }],
  });
  return lista.map(conAtraso);
}

async function obtenerSolicitud(id) {
  const solicitud = await prisma.solicitud.findUnique({ where: { id }, include: includeSolicitud });
  if (!solicitud) throw AppError.notFound('Solicitud no encontrada');
  return solicitud;
}

// RN08 y RN09: solo se entregan solicitudes autorizadas; los equipos pasan a PRESTADO.
export async function entregar(id, { observaciones }, encargado) {
  const solicitud = await obtenerSolicitud(id);
  if (solicitud.estado !== 'AUTORIZADA') {
    throw AppError.conflict(`Solo se entregan solicitudes autorizadas (estado actual: ${solicitud.estado})`);
  }
  if (solicitud.fechaInicio > hoy()) {
    throw AppError.conflict('Todavía no es la fecha de inicio del préstamo');
  }
  if (solicitud.fechaFin < hoy()) {
    throw AppError.conflict('El periodo autorizado ya terminó; el alumno debe hacer una nueva solicitud');
  }
  const noEnLaboratorio = solicitud.equipos.filter((e) => e.equipo.estado !== 'DISPONIBLE');
  if (noEnLaboratorio.length) {
    throw AppError.conflict(
      `Equipos no disponibles físicamente: ${noEnLaboratorio.map((e) => `${e.equipo.codigo} (${e.equipo.estado})`).join(', ')}`,
    );
  }

  return prisma.$transaction(async (tx) => {
    // updateMany con condición de estado evita entregar dos veces el mismo equipo
    const ids = solicitud.equipos.map((e) => e.equipoId);
    const { count } = await tx.equipo.updateMany({ where: { id: { in: ids }, estado: 'DISPONIBLE' }, data: { estado: 'PRESTADO' } });
    if (count !== ids.length) throw AppError.conflict('Otro usuario modificó los equipos; vuelve a intentarlo');

    const actualizada = await tx.solicitud.update({
      where: { id },
      data: { estado: 'ENTREGADA', entregadoPorId: encargado.id, fechaEntrega: new Date(), observaciones },
      include: includeSolicitud,
    });
    for (const { equipo } of solicitud.equipos) {
      await registrarMovimiento(tx, {
        tipo: 'ENTREGA',
        descripcion: `${equipo.codigo} entregado a ${solicitud.alumno.nombre} (solicitud #${id})`,
        usuarioId: encargado.id, equipoId: equipo.id, solicitudId: id,
      });
    }
    return conAtraso(actualizada);
  });
}

// RN08–RN10: solo se reciben préstamos entregados; dañado → estado DANADO + reporte automático.
export async function devolver(id, { equipos, observaciones }, encargado) {
  const solicitud = await obtenerSolicitud(id);
  if (solicitud.estado !== 'ENTREGADA') {
    throw AppError.conflict(`Solo se reciben préstamos entregados (estado actual: ${solicitud.estado})`);
  }
  const esperados = solicitud.equipos.map((e) => e.equipoId).sort();
  const recibidos = equipos.map((e) => e.equipoId).sort();
  if (esperados.length !== recibidos.length || esperados.some((v, i) => v !== recibidos[i])) {
    throw AppError.badRequest('Debes indicar la condición de todos los equipos del préstamo, sin repetir');
  }

  const atrasada = solicitud.fechaFin < hoy();
  return prisma.$transaction(async (tx) => {
    for (const item of equipos) {
      const { equipo } = solicitud.equipos.find((e) => e.equipoId === item.equipoId);
      const danado = item.condicion === 'DANADO';

      await tx.solicitudEquipo.update({
        where: { solicitudId_equipoId: { solicitudId: id, equipoId: item.equipoId } },
        data: { condicionDevolucion: item.condicion, observaciones: item.observaciones },
      });
      await tx.equipo.update({ where: { id: item.equipoId }, data: { estado: danado ? 'DANADO' : 'DISPONIBLE' } });
      await registrarMovimiento(tx, {
        tipo: 'DEVOLUCION',
        descripcion: `${equipo.codigo} devuelto por ${solicitud.alumno.nombre} en condición ${item.condicion}${atrasada ? ' (con atraso)' : ''}`,
        usuarioId: encargado.id, equipoId: item.equipoId, solicitudId: id,
      });
      if (danado) {
        await tx.reporteDano.create({
          data: { equipoId: item.equipoId, solicitudId: id, reportadoPorId: encargado.id, descripcion: item.observaciones },
        });
        await registrarMovimiento(tx, {
          tipo: 'DANO_REPORTADO',
          descripcion: `Daño en ${equipo.codigo} al devolverse: ${item.observaciones}`,
          usuarioId: encargado.id, equipoId: item.equipoId, solicitudId: id,
        });
      }
    }

    const actualizada = await tx.solicitud.update({
      where: { id },
      data: {
        estado: 'DEVUELTA', recibidoPorId: encargado.id, fechaDevolucion: new Date(),
        observaciones: [solicitud.observaciones, observaciones].filter(Boolean).join(' | ') || null,
      },
      include: includeSolicitud,
    });
    return { ...conAtraso(actualizada), devueltaConAtraso: atrasada };
  });
}
