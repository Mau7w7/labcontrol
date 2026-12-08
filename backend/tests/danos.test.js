import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, limpiarBD, crearUsuarios, crearCatalogo, tokens, auth, prisma, fecha } from './helpers.js';

describe('Daños, historial y panel (T07)', () => {
  let t, u, eq;
  beforeAll(async () => {
    await limpiarBD();
    u = await crearUsuarios();
    eq = (await crearCatalogo(3)).equipos;
    t = await tokens();
  });
  afterAll(() => prisma.$disconnect());

  it('solo encargado y administrador gestionan daños', async () => {
    const res = await api().post('/api/danos').set(auth(t.alumno)).send({ equipoId: eq[0].id, descripcion: 'No enciende' });
    expect(res.status).toBe(403);
  });

  it('reportar un daño marca el equipo como DANADO y bloquea su préstamo', async () => {
    const res = await api().post('/api/danos').set(auth(t.encargado)).send({ equipoId: eq[0].id, descripcion: 'No enciende' });
    expect(res.status).toBe(201);
    expect(res.body.estado).toBe('ABIERTO');
    expect((await prisma.equipo.findUnique({ where: { id: eq[0].id } })).estado).toBe('DANADO');

    const dup = await api().post('/api/danos').set(auth(t.encargado)).send({ equipoId: eq[0].id, descripcion: 'Otra vez' });
    expect(dup.status).toBe(409);

    const s = await api().post('/api/solicitudes').set(auth(t.alumno)).send({
      equipoIds: [eq[0].id], docenteId: u.docente.id, fechaInicio: fecha(1), fechaFin: fecha(1), motivo: 'Práctica',
    });
    expect(s.status).toBe(409);
  });

  it('RN11: resolver como reparado devuelve el equipo a DISPONIBLE', async () => {
    const [reporte] = await prisma.reporteDano.findMany({ where: { equipoId: eq[0].id } });
    const res = await api().post(`/api/danos/${reporte.id}/resolver`).set(auth(t.admin)).send({ resolucion: 'REPARADO', notas: 'Se cambió la fuente' });
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('RESUELTO');
    expect(res.body.equipo.estado).toBe('DISPONIBLE');
    expect((await api().post(`/api/danos/${reporte.id}/resolver`).set(auth(t.admin)).send({ resolucion: 'BAJA', notas: 'x x x' })).status).toBe(409);
  });

  it('RN11: resolver como irreparable da de baja el equipo', async () => {
    const r = await api().post('/api/danos').set(auth(t.encargado)).send({ equipoId: eq[1].id, descripcion: 'Tarjeta madre quemada' });
    const res = await api().post(`/api/danos/${r.body.id}/resolver`).set(auth(t.encargado)).send({ resolucion: 'BAJA', notas: 'Sin reparación' });
    expect(res.body.equipo.estado).toBe('BAJA');
  });

  it('lista reportes por estado', async () => {
    const res = await api().get('/api/danos?estado=RESUELTO').set(auth(t.encargado));
    expect(res.body).toHaveLength(2);
  });

  it('RN14: el historial muestra la trazabilidad del equipo y es de solo lectura', async () => {
    const res = await api().get(`/api/historial?equipoId=${eq[0].id}`).set(auth(t.encargado));
    expect(res.status).toBe(200);
    expect(res.body.map((m) => m.tipo)).toEqual(['DANO_RESUELTO', 'DANO_REPORTADO']);
    expect((await api().get('/api/historial').set(auth(t.alumno))).status).toBe(403);
    expect((await api().delete(`/api/historial/${res.body[0].id}`).set(auth(t.admin))).status).toBe(404);
  });

  it('el alumno ve el seguimiento de su propia solicitud', async () => {
    const s = await api().post('/api/solicitudes').set(auth(t.alumno)).send({
      equipoIds: [eq[2].id], docenteId: u.docente.id, fechaInicio: fecha(1), fechaFin: fecha(1), motivo: 'Práctica',
    });
    await api().post(`/api/solicitudes/${s.body.id}/autorizar`).set(auth(t.docente));
    const det = await api().get(`/api/solicitudes/${s.body.id}`).set(auth(t.alumno));
    expect(det.body.movimientos.map((m) => m.tipo)).toEqual(['SOLICITUD_CREADA', 'SOLICITUD_AUTORIZADA']);
  });

  it('el panel responde según el rol', async () => {
    const alumno = await api().get('/api/panel').set(auth(t.alumno));
    expect(alumno.body.rol).toBe('ALUMNO');
    expect(alumno.body.solicitudesPorEstado.AUTORIZADA).toBe(1);

    const docente = await api().get('/api/panel').set(auth(t.docente));
    expect(docente.body.pendientesPorAutorizar).toBe(0);

    const admin = await api().get('/api/panel').set(auth(t.admin));
    expect(admin.body.equiposPorEstado).toMatchObject({ DISPONIBLE: 2, BAJA: 1 });
    expect(admin.body.porEntregar).toBe(1);
    expect(admin.body.usuariosPorRol.ALUMNO).toBe(2);

    const enc = await api().get('/api/panel').set(auth(t.encargado));
    expect(enc.body.usuariosPorRol).toBeUndefined();
  });
});
