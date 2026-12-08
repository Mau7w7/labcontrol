import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { usuarioPublico } from './usuarios.select.js';

export function listar({ rol, activo, q }) {
  return prisma.usuario.findMany({
    where: {
      rol,
      activo,
      ...(q && {
        OR: [
          { nombre: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
          { matricula: { contains: q, mode: 'insensitive' } },
        ],
      }),
    },
    select: usuarioPublico,
    orderBy: [{ rol: 'asc' }, { nombre: 'asc' }],
  });
}

// Lista de docentes activos para que el alumno elija quién autoriza su solicitud.
export function listarDocentes() {
  return prisma.usuario.findMany({
    where: { rol: 'DOCENTE', activo: true },
    select: { id: true, nombre: true, email: true },
    orderBy: { nombre: 'asc' },
  });
}

export async function obtener(id) {
  const usuario = await prisma.usuario.findUnique({ where: { id }, select: usuarioPublico });
  if (!usuario) throw AppError.notFound('Usuario no encontrado');
  return usuario;
}

export async function crear({ password, ...datos }) {
  return prisma.usuario.create({
    data: { ...datos, passwordHash: await bcrypt.hash(password, 10) },
    select: usuarioPublico,
  });
}

export async function actualizar(id, { password, ...datos }, actor) {
  await obtener(id);
  // RN16: el administrador no puede desactivarse ni quitarse el rol a sí mismo.
  if (id === actor.id) {
    if (datos.activo === false) throw AppError.badRequest('No puedes desactivar tu propia cuenta');
    if (datos.rol && datos.rol !== 'ADMIN') throw AppError.badRequest('No puedes quitarte el rol de administrador');
  }
  const data = { ...datos };
  if (password) data.passwordHash = await bcrypt.hash(password, 10);
  return prisma.usuario.update({ where: { id }, data, select: usuarioPublico });
}
