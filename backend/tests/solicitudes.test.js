import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { api, limpiarBD, crearUsuarios, crearCatalogo, tokens, auth, prisma, fecha } from './helpers.js';

describe('Solicitudes y autorización (T05)', () => {
  let t, u, eq;

  const solicitar = (clave, datos = {}) =>
    api().post('/api/solicitudes').set(auth(t[clave])).send({
      equipoIds: [eq[0].id],
      docenteId: u.docente.id,
      fechaInicio: fecha(1),
      fechaFin: fecha(2),
      motivo: 'Práctica de laboratorio',
      ...datos,
    });

  beforeAll(async () => {
    await limpiarBD();
    u = await crearUsuarios();
    eq = (await crearCatalogo(5)).equipos;
    t = await tokens();
  });
  beforeEach(async () => {
    await prisma.movimiento.deleteMany();
    await prisma.solicitud.deleteMany();
    await prisma.equipo.updateMany({ data: { estado: 'DISPONIBLE' } });
  });
  afterAll(() => prisma.$disconnect());

  it('RN01: solo un alumno puede crear solicitudes', async () => {
    for (const rol of ['docente', 'encargado', 'admin']) {
      expect((await solicitar(rol)).status).toBe(403);
    }
    const res = await solicitar('alumno');
    expect(res.status).toBe(201);
    expect(res.body.estado).toBe('PENDIENTE');
    expect(res.body.equipos[0].equipo.codigo).toBe('EQ-1');
    const mov = await prisma.movimiento.findFirst({ where: { solicitudId: res.body.id } });
    expect(mov.tipo).toBe('SOLICITUD_CREADA');
  });

  it('RN02: valida número de equipos, fechas y duración', async () => {
    expect((await solicitar('alumno', { equipoIds: [] })).status).toBe(400);
    expect((await solicitar('alumno', { equipoIds: eq.slice(0, 4).map((e) => e.id) })).status).toBe(400);
    expect((await solicitar('alumno', { equipoIds: [eq[0].id, eq[0].id] })).status).toBe(400);
    expect((await solicitar('alumno', { fechaInicio: fecha(-1) })).status).toBe(400);
    expect((await solicitar('alumno', { fechaInicio: fecha(3), fechaFin: fecha(2) })).status).toBe(400);
    expect((await solicitar('alumno', { fechaInicio: fecha(1), fechaFin: fecha(8) })).status).toBe(400);
    expect((await solicitar('alumno', { fechaInicio: fecha(1), fechaFin: fecha(7) })).status).toBe(201);
  });

  it('el docente debe ser un docente activo', async () => {
    expect((await solicitar('alumno', { docenteId: u.encargado.id })).status).toBe(400);
  });

  it('RN03: máximo 2 solicitudes activas por alumno', async () => {
    expect((await solicitar('alumno', { equipoIds: [eq[0].id] })).status).toBe(201);
    expect((await solicitar('alumno', { equipoIds: [eq[1].id] })).status).toBe(201);
    const tercera = await solicitar('alumno', { equipoIds: [eq[2].id] });
    expect(tercera.status).toBe(409);
  });

  it('RN04: un alumno con préstamo vencido no puede solicitar', async () => {
    await prisma.solicitud.create({
      data: {
        alumnoId: u.alumno.id, docenteId: u.docente.id, motivo: 'Vencido', estado: 'ENTREGADA',
        fechaInicio: new Date(fecha(-5)), fechaFin: new Date(fecha(-2)),
        equipos: { create: [{ equipoId: eq[4].id }] },
      },
    });
    const res = await solicitar('alumno', { equipoIds: [eq[0].id] });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/vencido/);
  });

  it('RN05 y RN11: no se solicitan equipos dañados ni comprometidos', async () => {
    await prisma.equipo.update({ where: { id: eq[3].id }, data: { estado: 'DANADO' } });
    expect((await solicitar('alumno', { equipoIds: [eq[3].id] })).status).toBe(409);

    const a = await solicitar('alumno2', { equipoIds: [eq[0].id] });
    await api().post(`/api/solicitudes/${a.body.id}/autorizar`).set(auth(t.docente));
    const choque = await solicitar('alumno', { equipoIds: [eq[0].id] });
    expect(choque.status).toBe(409);
    expect(choque.body.error).toMatch(/EQ-1/);
  });

  it('el alumno solo ve sus solicitudes; el docente solo las dirigidas a él', async () => {
    const propia = await solicitar('alumno');
    const ajena = await solicitar('alumno2', { equipoIds: [eq[1].id], docenteId: u.docente2.id });

    const lista = await api().get('/api/solicitudes').set(auth(t.alumno));
    expect(lista.body.map((s) => s.id)).toEqual([propia.body.id]);
    expect((await api().get(`/api/solicitudes/${ajena.body.id}`).set(auth(t.alumno))).status).toBe(403);

    const doc = await api().get('/api/solicitudes').set(auth(t.docente));
    expect(doc.body.map((s) => s.id)).toEqual([propia.body.id]);
    expect((await api().get(`/api/solicitudes/${ajena.body.id}`).set(auth(t.docente))).status).toBe(403);

    const enc = await api().get('/api/solicitudes').set(auth(t.encargado));
    expect(enc.body).toHaveLength(2);
  });

  it('RN06: solo el docente asignado autoriza, y solo si está pendiente', async () => {
    const s = await solicitar('alumno');
    expect((await api().post(`/api/solicitudes/${s.body.id}/autorizar`).set(auth(t.docente2))).status).toBe(403);
    expect((await api().post(`/api/solicitudes/${s.body.id}/autorizar`).set(auth(t.alumno))).status).toBe(403);

    const ok = await api().post(`/api/solicitudes/${s.body.id}/autorizar`).set(auth(t.docente));
    expect(ok.status).toBe(200);
    expect(ok.body.estado).toBe('AUTORIZADA');

    const otraVez = await api().post(`/api/solicitudes/${s.body.id}/rechazar`).set(auth(t.docente)).send({ motivo: 'Ya no' });
    expect(otraVez.status).toBe(409);
  });

  it('RN06: el rechazo exige motivo y queda registrado', async () => {
    const s = await solicitar('alumno');
    expect((await api().post(`/api/solicitudes/${s.body.id}/rechazar`).set(auth(t.docente)).send({})).status).toBe(400);
    const res = await api().post(`/api/solicitudes/${s.body.id}/rechazar`).set(auth(t.docente)).send({ motivo: 'No es para la materia' });
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('RECHAZADA');
    expect(res.body.motivoRechazo).toBe('No es para la materia');
  });

  it('RN07: al autorizar se revalida la disponibilidad', async () => {
    const s1 = await solicitar('alumno', { equipoIds: [eq[0].id] });
    const s2 = await solicitar('alumno2', { equipoIds: [eq[0].id] }); // ambas pendientes: permitido
    expect(s2.status).toBe(201);
    expect((await api().post(`/api/solicitudes/${s1.body.id}/autorizar`).set(auth(t.docente))).status).toBe(200);
    const segunda = await api().post(`/api/solicitudes/${s2.body.id}/autorizar`).set(auth(t.docente));
    expect(segunda.status).toBe(409);
  });

  it('RN12: el alumno cancela sus solicitudes antes de la entrega', async () => {
    const s = await solicitar('alumno');
    expect((await api().post(`/api/solicitudes/${s.body.id}/cancelar`).set(auth(t.alumno2))).status).toBe(403);
    const res = await api().post(`/api/solicitudes/${s.body.id}/cancelar`).set(auth(t.alumno));
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('CANCELADA');
    expect((await api().post(`/api/solicitudes/${s.body.id}/cancelar`).set(auth(t.alumno))).status).toBe(409);
  });
});
