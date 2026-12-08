import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

export function firmarToken(usuario) {
  return jwt.sign({ sub: usuario.id, rol: usuario.rol }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

/** Verifica el JWT y carga el usuario (activo) en req.usuario. */
export async function authenticate(req, res, next) {
  const header = req.headers.authorization ?? '';
  const [tipo, token] = header.split(' ');
  if (tipo !== 'Bearer' || !token) return next(AppError.unauthorized('Falta el token de acceso'));

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    return next(AppError.unauthorized('Token inválido o expirado'));
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, nombre: true, email: true, rol: true, activo: true },
  });
  if (!usuario || !usuario.activo) return next(AppError.unauthorized('Usuario inexistente o desactivado'));

  req.usuario = usuario;
  next();
}

/** Restringe la ruta a los roles indicados. Usar después de authenticate. */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario?.rol)) return next(AppError.forbidden());
    next();
  };
}
