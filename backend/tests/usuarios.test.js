import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, limpiarBD, crearUsuarios, tokens, auth, prisma } from './helpers.js';

describe('Usuarios (T03)', () => {
  let t, u;
  beforeAll(async () => {
    await limpiarBD();
    u = await crearUsuarios();
    t = await tokens();
  });
  afterAll(() => prisma.$disconnect());

  it('solo el administrador lista usuarios', async () => {
    for (const rol of ['alumno', 'docente', 'encargado']) {
      expect((await api().get('/api/usuarios').set(auth(t[rol]))).status).toBe(403);
    }
    const res = await api().get('/api/usuarios').set(auth(t.admin));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(6);
    expect(res.body[0].passwordHash).toBeUndefined();
  });

  it('filtra por rol', async () => {
    const res = await api().get('/api/usuarios?rol=DOCENTE').set(auth(t.admin));
    expect(res.body.map((x) => x.rol)).toEqual(['DOCENTE', 'DOCENTE']);
  });

  it('cualquier usuario autenticado puede ver la lista de docentes activos', async () => {
    const res = await api().get('/api/usuarios/docentes').set(auth(t.alumno));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it('el administrador crea un encargado y cambia su rol', async () => {
    const creado = await api().post('/api/usuarios').set(auth(t.admin)).send({
      nombre: 'Otro Encargado', email: 'enc2@test.edu', password: 'Segura123', rol: 'ENCARGADO',
    });
    expect(creado.status).toBe(201);
    const editado = await api().patch(`/api/usuarios/${creado.body.id}`).set(auth(t.admin)).send({ rol: 'DOCENTE' });
    expect(editado.status).toBe(200);
    expect(editado.body.rol).toBe('DOCENTE');
  });

  it('RN16: el administrador no puede desactivarse ni quitarse el rol', async () => {
    const r1 = await api().patch(`/api/usuarios/${u.admin.id}`).set(auth(t.admin)).send({ activo: false });
    const r2 = await api().patch(`/api/usuarios/${u.admin.id}`).set(auth(t.admin)).send({ rol: 'ALUMNO' });
    expect(r1.status).toBe(400);
    expect(r2.status).toBe(400);
  });

  it('el administrador desactiva a otro usuario', async () => {
    const res = await api().patch(`/api/usuarios/${u.alumno2.id}`).set(auth(t.admin)).send({ activo: false });
    expect(res.status).toBe(200);
    expect(res.body.activo).toBe(false);
  });

  it('responde 404 para un usuario inexistente', async () => {
    expect((await api().get('/api/usuarios/9999').set(auth(t.admin))).status).toBe(404);
  });
});
