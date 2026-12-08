import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { hoy } from '../src/utils/fechas.js';

export const app = createApp();
export const api = () => request(app);
export const PASSWORD = 'Password123';

/** Borra todas las tablas (orden inverso a las dependencias). */
export async function limpiarBD() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE movimientos, reportes_dano, solicitud_equipos, solicitudes, equipos, categorias, laboratorios, usuarios RESTART IDENTITY CASCADE',
  );
}

/** Crea un usuario por rol más un segundo alumno y un segundo docente. */
export async function crearUsuarios() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const datos = [
    ['admin', 'Admin', 'ADMIN'],
    ['encargado', 'Encargado', 'ENCARGADO'],
    ['docente', 'Docente Uno', 'DOCENTE'],
    ['docente2', 'Docente Dos', 'DOCENTE'],
    ['alumno', 'Alumno Uno', 'ALUMNO'],
    ['alumno2', 'Alumno Dos', 'ALUMNO'],
  ];
  const usuarios = {};
  for (const [clave, nombre, rol] of datos) {
    usuarios[clave] = await prisma.usuario.create({
      data: { nombre, email: `${clave}@test.edu`, rol, passwordHash, matricula: rol === 'ALUMNO' ? `M-${clave}` : null },
    });
  }
  return usuarios;
}

/** Inicia sesión y devuelve el token. */
export async function token(clave) {
  const res = await api().post('/api/auth/login').send({ email: `${clave}@test.edu`, password: PASSWORD });
  if (res.status !== 200) throw new Error(`No se pudo iniciar sesión como ${clave}: ${res.text}`);
  return res.body.token;
}

/** Tokens de todos los usuarios de prueba. */
export async function tokens() {
  const claves = ['admin', 'encargado', 'docente', 'docente2', 'alumno', 'alumno2'];
  const out = {};
  for (const c of claves) out[c] = await token(c);
  return out;
}

/** Catálogo mínimo: 1 categoría, 1 laboratorio y n equipos disponibles. */
export async function crearCatalogo(n = 5) {
  const categoria = await prisma.categoria.create({ data: { nombre: 'Laptops' } });
  const laboratorio = await prisma.laboratorio.create({ data: { nombre: 'Lab 1' } });
  const equipos = [];
  for (let i = 1; i <= n; i++) {
    equipos.push(
      await prisma.equipo.create({
        data: { codigo: `EQ-${i}`, nombre: `Equipo ${i}`, categoriaId: categoria.id, laboratorioId: laboratorio.id },
      }),
    );
  }
  return { categoria, laboratorio, equipos };
}

/** Fecha ISO (YYYY-MM-DD) a n días de hoy. */
export function fecha(n) {
  const d = hoy();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const auth = (t) => ({ Authorization: `Bearer ${t}` });
export { prisma };
