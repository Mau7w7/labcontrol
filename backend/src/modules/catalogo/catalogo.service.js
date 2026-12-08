import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../utils/AppError.js';

/**
 * Categorías y laboratorios tienen el mismo comportamiento (catálogos simples),
 * así que se crea un servicio genérico para cada modelo.
 */
function crearServicio(modelo, etiqueta) {
  const repo = prisma[modelo];
  return {
    listar: () =>
      repo.findMany({ orderBy: { nombre: 'asc' }, include: { _count: { select: { equipos: true } } } }),
    crear: (data) => repo.create({ data }),
    async actualizar(id, data) {
      if (!(await repo.findUnique({ where: { id } }))) throw AppError.notFound(`${etiqueta} no encontrada`);
      return repo.update({ where: { id }, data });
    },
    async eliminar(id) {
      const item = await repo.findUnique({ where: { id }, include: { _count: { select: { equipos: true } } } });
      if (!item) throw AppError.notFound(`${etiqueta} no encontrada`);
      if (item._count.equipos > 0) {
        throw AppError.conflict(`No se puede eliminar: hay ${item._count.equipos} equipo(s) asociados`);
      }
      await repo.delete({ where: { id } });
    },
  };
}

export const categorias = crearServicio('categoria', 'Categoría');
export const laboratorios = crearServicio('laboratorio', 'Laboratorio');
