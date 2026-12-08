import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { registrarMovimiento } from '../../utils/historial.js';
import { buscarConflictos, estadoPrestable, ESTADOS_QUE_COMPROMETEN } from './disponibilidad.js';
import { hoy } from '../../utils/fechas.js';

const include = {
  categoria: { select: { id: true, nombre: true } },
  laboratorio: { select: { id: true, nombre: true, ubicacion: true } },
};

export async function listar({ q, categoriaId, laboratorioId, estado, incluirBaja, desde, hasta }) {
  const equipos = await prisma.equipo.findMany({
    where: {
      categoriaId,
      laboratorioId,
      estado: estado ?? (incluirBaja ? undefined : { not: 'BAJA' }),
      ...(q && {
        OR: [
          { nombre: { contains: q, mode: 'insensitive' } },
          { codigo: { contains: q, mode: 'insensitive' } },
          { marca: { contains: q, mode: 'insensitive' } },
          { modelo: { contains: q, mode: 'insensitive' } },
        ],
      }),
    },
    include,
    orderBy: { codigo: 'asc' },
  });

  // Si se pide un rango de fechas, se indica si cada equipo está disponible en él.
  if (desde && hasta) {
    const conflictos = await buscarConflictos(equipos.map((e) => e.id), desde, hasta);
    const ocupados = new Set(conflictos.map((c) => c.equipoId));
    return equipos.map((e) => ({ ...e, disponibleEnRango: estadoPrestable(e.estado) && !ocupados.has(e.id) }));
  }
  return equipos;
}

export async function obtener(id) {
  const equipo = await prisma.equipo.findUnique({
    where: { id },
    include: {
      ...include,
      // Compromisos vigentes o futuros, para mostrar el calendario del equipo
      solicitudes: {
        where: { solicitud: { estado: { in: ['PENDIENTE', ...ESTADOS_QUE_COMPROMETEN] }, fechaFin: { gte: hoy() } } },
        select: { solicitud: { select: { id: true, estado: true, fechaInicio: true, fechaFin: true } } },
      },
      reportesDano: { where: { estado: 'ABIERTO' }, select: { id: true, descripcion: true, creadoEn: true } },
    },
  });
  if (!equipo) throw AppError.notFound('Equipo no encontrado');
  const { solicitudes, ...resto } = equipo;
  return { ...resto, compromisos: solicitudes.map((s) => s.solicitud) };
}

export async function disponibilidad(id, { desde, hasta }) {
  const equipo = await prisma.equipo.findUnique({ where: { id }, select: { id: true, codigo: true, estado: true } });
  if (!equipo) throw AppError.notFound('Equipo no encontrado');

  if (!estadoPrestable(equipo.estado)) {
    return { equipoId: id, disponible: false, motivo: `El equipo está en estado ${equipo.estado}`, conflictos: [] };
  }
  const conflictos = (await buscarConflictos([id], desde, hasta)).map((c) => c.solicitud);
  return {
    equipoId: id,
    disponible: conflictos.length === 0,
    motivo: conflictos.length ? 'El equipo ya está comprometido en esas fechas' : null,
    conflictos,
  };
}

async function validarReferencias({ categoriaId, laboratorioId }) {
  if (categoriaId && !(await prisma.categoria.findUnique({ where: { id: categoriaId } }))) {
    throw AppError.badRequest('La categoría no existe');
  }
  if (laboratorioId && !(await prisma.laboratorio.findUnique({ where: { id: laboratorioId } }))) {
    throw AppError.badRequest('El laboratorio no existe');
  }
}

export async function crear(data, actor) {
  await validarReferencias(data);
  return prisma.$transaction(async (tx) => {
    const equipo = await tx.equipo.create({ data, include });
    await registrarMovimiento(tx, {
      tipo: 'EQUIPO_ALTA', descripcion: `Alta del equipo ${equipo.codigo}`, usuarioId: actor.id, equipoId: equipo.id,
    });
    return equipo;
  });
}

export async function actualizar(id, data, actor) {
  const actual = await prisma.equipo.findUnique({ where: { id } });
  if (!actual) throw AppError.notFound('Equipo no encontrado');
  if (actual.estado === 'BAJA') throw AppError.conflict('No se puede editar un equipo dado de baja');
  await validarReferencias(data);

  return prisma.$transaction(async (tx) => {
    const equipo = await tx.equipo.update({ where: { id }, data, include });
    await registrarMovimiento(tx, {
      tipo: 'EQUIPO_EDICION',
      descripcion: `Edición de ${equipo.codigo}: ${Object.keys(data).join(', ')}`,
      usuarioId: actor.id,
      equipoId: id,
    });
    return equipo;
  });
}

// RN13: baja lógica; no se permite si el equipo está prestado o comprometido.
export async function darDeBaja(id, { motivo }, actor) {
  const equipo = await prisma.equipo.findUnique({ where: { id } });
  if (!equipo) throw AppError.notFound('Equipo no encontrado');
  if (equipo.estado === 'BAJA') throw AppError.conflict('El equipo ya está dado de baja');
  if (equipo.estado === 'PRESTADO') throw AppError.conflict('No se puede dar de baja un equipo prestado');

  const comprometido = await prisma.solicitudEquipo.count({
    where: { equipoId: id, solicitud: { estado: { in: ['PENDIENTE', 'AUTORIZADA'] } } },
  });
  if (comprometido) {
    throw AppError.conflict('El equipo tiene solicitudes pendientes o autorizadas; resuélvelas antes de darlo de baja');
  }

  return prisma.$transaction(async (tx) => {
    const actualizado = await tx.equipo.update({ where: { id }, data: { estado: 'BAJA' }, include });
    await registrarMovimiento(tx, {
      tipo: 'EQUIPO_BAJA', descripcion: `Baja de ${equipo.codigo}: ${motivo}`, usuarioId: actor.id, equipoId: id,
    });
    return actualizado;
  });
}
