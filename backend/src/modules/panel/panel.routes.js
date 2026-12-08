import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { prisma } from '../../lib/prisma.js';
import { hoy } from '../../utils/fechas.js';

/** Convierte un groupBy de Prisma en { valor: cantidad }. */
const contar = (grupos, campo) => Object.fromEntries(grupos.map((g) => [g[campo], g._count._all]));

async function panelAlumno(usuario) {
  const where = { alumnoId: usuario.id };
  const [porEstado, atrasadas] = await Promise.all([
    prisma.solicitud.groupBy({ by: ['estado'], where, _count: { _all: true } }),
    prisma.solicitud.count({ where: { ...where, estado: 'ENTREGADA', fechaFin: { lt: hoy() } } }),
  ]);
  return { solicitudesPorEstado: contar(porEstado, 'estado'), atrasadas };
}

async function panelDocente(usuario) {
  const where = { docenteId: usuario.id };
  const porEstado = await prisma.solicitud.groupBy({ by: ['estado'], where, _count: { _all: true } });
  return { solicitudesPorEstado: contar(porEstado, 'estado'), pendientesPorAutorizar: contar(porEstado, 'estado').PENDIENTE ?? 0 };
}

async function panelOperativo(usuario) {
  const [equiposPorEstado, porEntregar, activos, atrasados, danosAbiertos, pendientes, masPrestados] = await Promise.all([
    prisma.equipo.groupBy({ by: ['estado'], _count: { _all: true } }),
    prisma.solicitud.count({ where: { estado: 'AUTORIZADA' } }),
    prisma.solicitud.count({ where: { estado: 'ENTREGADA' } }),
    prisma.solicitud.count({ where: { estado: 'ENTREGADA', fechaFin: { lt: hoy() } } }),
    prisma.reporteDano.count({ where: { estado: 'ABIERTO' } }),
    prisma.solicitud.count({ where: { estado: 'PENDIENTE' } }),
    prisma.solicitudEquipo.groupBy({
      by: ['equipoId'],
      where: { solicitud: { estado: { in: ['ENTREGADA', 'DEVUELTA'] } } },
      _count: { _all: true },
      orderBy: { _count: { equipoId: 'desc' } },
      take: 5,
    }),
  ]);
  const equipos = await prisma.equipo.findMany({
    where: { id: { in: masPrestados.map((m) => m.equipoId) } },
    select: { id: true, codigo: true, nombre: true },
  });
  const resultado = {
    equiposPorEstado: contar(equiposPorEstado, 'estado'),
    porEntregar, activos, atrasados, danosAbiertos, pendientesDeAutorizacion: pendientes,
    masPrestados: masPrestados.map((m) => ({ ...equipos.find((e) => e.id === m.equipoId), prestamos: m._count._all })),
  };
  if (usuario.rol === 'ADMIN') {
    const usuarios = await prisma.usuario.groupBy({ by: ['rol'], where: { activo: true }, _count: { _all: true } });
    resultado.usuariosPorRol = contar(usuarios, 'rol');
  }
  return resultado;
}

const router = Router();
router.get('/', authenticate, async (req, res) => {
  const { usuario } = req;
  const datos =
    usuario.rol === 'ALUMNO' ? await panelAlumno(usuario)
      : usuario.rol === 'DOCENTE' ? await panelDocente(usuario)
        : await panelOperativo(usuario);
  res.json({ rol: usuario.rol, ...datos });
});

export default router;
