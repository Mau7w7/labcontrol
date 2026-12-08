// Datos semilla para desarrollo y demostración (T02).
// No borra nada: si ya hay usuarios, no hace cambios. Para empezar de cero: npm run db:reset
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { hoy } from '../src/utils/fechas.js';

const prisma = new PrismaClient();
const PASSWORD = 'LabControl123';

const dias = (n) => {
  const d = hoy();
  d.setUTCDate(d.getUTCDate() + n);
  return d;
};

async function main() {
  if ((await prisma.usuario.count()) > 0) {
    console.log('La base de datos ya tiene datos; el seed no hace cambios. Usa "npm run db:reset" para reiniciarla.');
    return;
  }

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const crearUsuario = (data) => prisma.usuario.create({ data: { ...data, passwordHash } });

  const admin = await crearUsuario({ nombre: 'Administrador General', email: 'admin@labcontrol.edu', rol: 'ADMIN' });
  const encargado = await crearUsuario({ nombre: 'Laura Méndez (Encargada)', email: 'encargado@labcontrol.edu', rol: 'ENCARGADO' });
  const docente = await crearUsuario({ nombre: 'Dr. Jorge Ramírez', email: 'docente@labcontrol.edu', rol: 'DOCENTE' });
  await crearUsuario({ nombre: 'Mtra. Ana Torres', email: 'docente2@labcontrol.edu', rol: 'DOCENTE' });
  const alumno = await crearUsuario({ nombre: 'Carlos Pérez', email: 'alumno@labcontrol.edu', matricula: 'A2024001', rol: 'ALUMNO' });
  const alumna = await crearUsuario({ nombre: 'María López', email: 'alumno2@labcontrol.edu', matricula: 'A2024002', rol: 'ALUMNO' });

  const categorias = {};
  for (const [nombre, descripcion] of [
    ['Laptops', 'Computadoras portátiles'],
    ['Proyectores', 'Proyectores y pantallas'],
    ['Cables y adaptadores', 'HDMI, VGA, USB-C, extensiones'],
    ['Herramientas', 'Herramientas de mano y medición'],
    ['Electrónica', 'Kits, tarjetas de desarrollo y componentes'],
  ]) {
    categorias[nombre] = await prisma.categoria.create({ data: { nombre, descripcion } });
  }

  const labs = {};
  for (const [nombre, ubicacion] of [
    ['Laboratorio de Cómputo 1', 'Edificio A, planta baja'],
    ['Laboratorio de Electrónica', 'Edificio B, primer piso'],
    ['Laboratorio de Redes', 'Edificio A, segundo piso'],
  ]) {
    labs[nombre] = await prisma.laboratorio.create({ data: { nombre, ubicacion } });
  }

  const equiposData = [
    ['LAP-001', 'Laptop Dell Latitude 5440', 'Laptops', 'Laboratorio de Cómputo 1', 'Dell', 'Latitude 5440'],
    ['LAP-002', 'Laptop Dell Latitude 5440', 'Laptops', 'Laboratorio de Cómputo 1', 'Dell', 'Latitude 5440'],
    ['LAP-003', 'Laptop Lenovo ThinkPad E14', 'Laptops', 'Laboratorio de Cómputo 1', 'Lenovo', 'ThinkPad E14'],
    ['LAP-004', 'MacBook Air M2', 'Laptops', 'Laboratorio de Redes', 'Apple', 'MacBook Air M2'],
    ['PRO-001', 'Proyector Epson PowerLite', 'Proyectores', 'Laboratorio de Cómputo 1', 'Epson', 'PowerLite X49'],
    ['PRO-002', 'Proyector BenQ MS560', 'Proyectores', 'Laboratorio de Redes', 'BenQ', 'MS560'],
    ['CAB-001', 'Cable HDMI 3 m', 'Cables y adaptadores', 'Laboratorio de Cómputo 1', 'Steren', 'HDMI-3M'],
    ['CAB-002', 'Adaptador USB-C a HDMI', 'Cables y adaptadores', 'Laboratorio de Cómputo 1', 'Anker', 'A8312'],
    ['CAB-003', 'Extensión eléctrica 5 m', 'Cables y adaptadores', 'Laboratorio de Electrónica', 'Truper', 'EXT-5'],
    ['HER-001', 'Multímetro digital', 'Herramientas', 'Laboratorio de Electrónica', 'Fluke', '115'],
    ['HER-002', 'Cautín 60 W', 'Herramientas', 'Laboratorio de Electrónica', 'Weller', 'SP60'],
    ['HER-003', 'Ponchadora RJ45', 'Herramientas', 'Laboratorio de Redes', 'Truper', 'PON-45'],
    ['ELE-001', 'Kit Arduino Uno', 'Electrónica', 'Laboratorio de Electrónica', 'Arduino', 'Uno R4'],
    ['ELE-002', 'Raspberry Pi 5', 'Electrónica', 'Laboratorio de Electrónica', 'Raspberry Pi', '5 (8 GB)'],
    ['ELE-003', 'Osciloscopio digital', 'Electrónica', 'Laboratorio de Electrónica', 'Rigol', 'DS1054Z'],
  ];

  const equipos = {};
  for (const [codigo, nombre, cat, lab, marca, modelo] of equiposData) {
    equipos[codigo] = await prisma.equipo.create({
      data: { codigo, nombre, marca, modelo, categoriaId: categorias[cat].id, laboratorioId: labs[lab].id },
    });
    await prisma.movimiento.create({
      data: { tipo: 'EQUIPO_ALTA', descripcion: `Alta del equipo ${codigo}`, usuarioId: admin.id, equipoId: equipos[codigo].id },
    });
  }

  // Préstamo en curso: LAP-003 y CAB-001 entregados a Carlos
  const enCurso = await prisma.solicitud.create({
    data: {
      alumnoId: alumno.id, docenteId: docente.id, motivo: 'Exposición de proyecto final',
      fechaInicio: dias(-1), fechaFin: dias(2), estado: 'ENTREGADA',
      fechaResolucion: dias(-2), entregadoPorId: encargado.id, fechaEntrega: dias(-1),
      equipos: { create: [{ equipoId: equipos['LAP-003'].id }, { equipoId: equipos['CAB-001'].id }] },
    },
  });
  await prisma.equipo.updateMany({ where: { codigo: { in: ['LAP-003', 'CAB-001'] } }, data: { estado: 'PRESTADO' } });
  for (const [tipo, usuarioId, descripcion] of [
    ['SOLICITUD_CREADA', alumno.id, 'Solicitud creada'],
    ['SOLICITUD_AUTORIZADA', docente.id, 'Solicitud autorizada'],
    ['ENTREGA', encargado.id, 'Equipos entregados'],
  ]) {
    await prisma.movimiento.create({ data: { tipo, descripcion: `${descripcion} (#${enCurso.id})`, usuarioId, solicitudId: enCurso.id } });
  }

  // Solicitud pendiente de autorización: María pide un proyector
  const pendiente = await prisma.solicitud.create({
    data: {
      alumnoId: alumna.id, docenteId: docente.id, motivo: 'Práctica de presentación en clase',
      fechaInicio: dias(1), fechaFin: dias(1),
      equipos: { create: [{ equipoId: equipos['PRO-001'].id }] },
    },
  });
  await prisma.movimiento.create({
    data: { tipo: 'SOLICITUD_CREADA', descripcion: `Solicitud creada (#${pendiente.id})`, usuarioId: alumna.id, solicitudId: pendiente.id },
  });

  // Equipo dañado con reporte abierto
  await prisma.equipo.update({ where: { id: equipos['HER-002'].id }, data: { estado: 'DANADO' } });
  await prisma.reporteDano.create({
    data: { equipoId: equipos['HER-002'].id, reportadoPorId: encargado.id, descripcion: 'La punta no calienta; posible resistencia dañada.' },
  });
  await prisma.movimiento.create({
    data: { tipo: 'DANO_REPORTADO', descripcion: 'Daño reportado en HER-002: la punta no calienta', usuarioId: encargado.id, equipoId: equipos['HER-002'].id },
  });

  console.log('Datos semilla creados. Usuarios (contraseña para todos: %s):', PASSWORD);
  console.table([
    ['ADMIN', 'admin@labcontrol.edu'],
    ['ENCARGADO', 'encargado@labcontrol.edu'],
    ['DOCENTE', 'docente@labcontrol.edu'],
    ['DOCENTE', 'docente2@labcontrol.edu'],
    ['ALUMNO', 'alumno@labcontrol.edu'],
    ['ALUMNO', 'alumno2@labcontrol.edu'],
  ].map(([rol, email]) => ({ rol, email })));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
