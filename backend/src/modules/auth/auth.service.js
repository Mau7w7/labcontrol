import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { firmarToken } from '../../middlewares/auth.js';
import { usuarioPublico } from '../usuarios/usuarios.select.js';

// RN15: el registro público siempre crea un Alumno.
export async function registrar({ nombre, email, matricula, password }) {
  const existe = await prisma.usuario.findFirst({ where: { OR: [{ email }, { matricula }] } });
  if (existe) throw AppError.conflict('Ya existe una cuenta con ese correo o matrícula');

  const usuario = await prisma.usuario.create({
    data: { nombre, email, matricula, passwordHash: await bcrypt.hash(password, 10), rol: 'ALUMNO' },
    select: usuarioPublico,
  });
  return { token: firmarToken(usuario), usuario };
}

export async function login({ email, password }) {
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  const ok = usuario && (await bcrypt.compare(password, usuario.passwordHash));
  if (!ok) throw AppError.unauthorized('Correo o contraseña incorrectos');
  // RN16: un usuario desactivado no puede iniciar sesión.
  if (!usuario.activo) throw AppError.forbidden('Tu cuenta está desactivada. Contacta al administrador.');

  const { passwordHash, ...publico } = usuario;
  return { token: firmarToken(usuario), usuario: publico };
}
