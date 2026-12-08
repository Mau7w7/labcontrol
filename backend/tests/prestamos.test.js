import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { api, limpiarBD, crearUsuarios, crearCatalogo, tokens, auth, prisma, fecha } from './helpers.js';

describe('Entregas y devoluciones (T06)', () => {
  let t, u, eq;

  async function solicitudAutorizada(equipoIds, { inicio = 0, fin = 2, alumno = 'alumno' } = {}) {
    const s = await api().post('/api/solicitudes').set(auth(t[alumno])).send({
      equipoIds, docenteId: u.docente.id, fechaInicio: fecha(inicio), fechaFin: fecha(fin), motivo: 'Proyecto final',
    });
    expect(s.status).toBe(201);
    const a = await api().post(`/api/solicitudes/${s.body.id}/autorizar`).set(auth(t.docente));
    expect(a.status).toBe(200);
    return s.body.id;
  }
  const entregar = (id, clave = 'encargado') => api().post(`/api/prestamos/${id}/entrega`).set(auth(t[clave])).send({});
  const devolver = (id, equipos, clave = 'encargado') =>
    api().post(`/api/prestamos/${id}/devolucion`).set(auth(t[clave])).send({ equipos });

  beforeAll(async () => {
    await limpiarBD();
    u = await crearUsuarios();
    eq = (await crearCatalogo(4)).equipos;
    t = await tokens();
  });
  beforeEach(async () => {
    await prisma.movimiento.deleteMany();
    await prisma.reporteDano.deleteMany();
    await prisma.solicitud.deleteMany();
    await prisma.equipo.updateMany({ data: { estado: 'DISPONIBLE' } });
  });
  afterAll(() => prisma.$disconnect());

  it('solo encargado y administrador acceden al módulo', async () => {
    for (const rol of ['alumno', 'docente']) {
      expect((await api().get('/api/prestamos/activos').set(auth(t[rol]))).status).toBe(403);
    }
    expect((await api().get('/api/prestamos/activos').set(auth(t.admin))).status).toBe(200);
  });

  it('RN08: no se entrega una solicitud pendiente', async () => {
    const s = await api().post('/api/solicitudes').set(auth(t.alumno)).send({
      equipoIds: [eq[0].id], docenteId: u.docente.id, fechaInicio: fecha(0), fechaFin: fecha(1), motivo: 'Práctica',
    });
    const res = await entregar(s.body.id);
    expect(res.status).toBe(409);
  });

  it('no se entrega antes de la fecha de inicio', async () => {
    const id = await solicitudAutorizada([eq[0].id], { inicio: 2, fin: 3 });
    expect((await entregar(id)).status).toBe(409);
  });

  it('RN09: la entrega pasa la solicitud a ENTREGADA y los equipos a PRESTADO', async () => {
    const id = await solicitudAutorizada([eq[0].id, eq[1].id]);
    const pendientes = await api().get('/api/prestamos/por-entregar').set(auth(t.encargado));
    expect(pendientes.body.map((s) => s.id)).toContain(id);

    const res = await entregar(id);
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('ENTREGADA');
    expect(res.body.entregadoPor.id).toBe(u.encargado.id);
    const estados = await prisma.equipo.findMany({ where: { id: { in: [eq[0].id, eq[1].id] } } });
    expect(estados.every((e) => e.estado === 'PRESTADO')).toBe(true);
    expect(await prisma.movimiento.count({ where: { tipo: 'ENTREGA', solicitudId: id } })).toBe(2);

    const activos = await api().get('/api/prestamos/activos').set(auth(t.encargado));
    expect(activos.body.map((s) => s.id)).toEqual([id]);
    expect((await entregar(id)).status).toBe(409); // no se entrega dos veces
  });

  it('la devolución debe incluir todos los equipos del préstamo', async () => {
    const id = await solicitudAutorizada([eq[0].id, eq[1].id]);
    await entregar(id);
    const res = await devolver(id, [{ equipoId: eq[0].id, condicion: 'BUENO' }]);
    expect(res.status).toBe(400);
  });

  it('RN09: devolución en buen estado deja los equipos disponibles', async () => {
    const id = await solicitudAutorizada([eq[0].id]);
    await entregar(id);
    const res = await devolver(id, [{ equipoId: eq[0].id, condicion: 'BUENO' }]);
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('DEVUELTA');
    expect(res.body.recibidoPor.id).toBe(u.encargado.id);
    expect((await prisma.equipo.findUnique({ where: { id: eq[0].id } })).estado).toBe('DISPONIBLE');
    expect((await devolver(id, [{ equipoId: eq[0].id, condicion: 'BUENO' }])).status).toBe(409);
  });

  it('RN10: devolución con daño exige descripción, marca el equipo y abre un reporte', async () => {
    const id = await solicitudAutorizada([eq[0].id, eq[1].id]);
    await entregar(id);
    const sinDescripcion = await devolver(id, [
      { equipoId: eq[0].id, condicion: 'DANADO' },
      { equipoId: eq[1].id, condicion: 'BUENO' },
    ]);
    expect(sinDescripcion.status).toBe(400);

    const res = await devolver(id, [
      { equipoId: eq[0].id, condicion: 'DANADO', observaciones: 'Pantalla estrellada' },
      { equipoId: eq[1].id, condicion: 'BUENO' },
    ]);
    expect(res.status).toBe(200);
    expect((await prisma.equipo.findUnique({ where: { id: eq[0].id } })).estado).toBe('DANADO');
    expect((await prisma.equipo.findUnique({ where: { id: eq[1].id } })).estado).toBe('DISPONIBLE');
    const reporte = await prisma.reporteDano.findFirst({ where: { equipoId: eq[0].id } });
    expect(reporte).toMatchObject({ estado: 'ABIERTO', solicitudId: id, descripcion: 'Pantalla estrellada' });
  });

  it('detecta préstamos atrasados', async () => {
    await prisma.solicitud.create({
      data: {
        alumnoId: u.alumno2.id, docenteId: u.docente.id, motivo: 'Atrasado', estado: 'ENTREGADA',
        fechaInicio: new Date(fecha(-4)), fechaFin: new Date(fecha(-1)),
        equipos: { create: [{ equipoId: eq[3].id }] },
      },
    });
    await prisma.equipo.update({ where: { id: eq[3].id }, data: { estado: 'PRESTADO' } });
    const res = await api().get('/api/prestamos/activos?atrasados=true').set(auth(t.encargado));
    expect(res.body).toHaveLength(1);
    expect(res.body[0].atrasada).toBe(true);

    // El equipo con préstamo vencido no se puede comprometer en ninguna fecha
    const disp = await api().get(`/api/equipos/${eq[3].id}/disponibilidad?desde=${fecha(10)}&hasta=${fecha(11)}`).set(auth(t.alumno));
    expect(disp.body.disponible).toBe(false);
  });
});
