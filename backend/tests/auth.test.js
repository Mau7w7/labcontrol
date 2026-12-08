import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, limpiarBD, crearUsuarios, token, auth, prisma, PASSWORD } from './helpers.js';

describe('Autenticación (T03)', () => {
  beforeAll(async () => {
    await limpiarBD();
    await crearUsuarios();
  });
  afterAll(() => prisma.$disconnect());

  it('GET /api/health responde ok', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('inicia sesión con credenciales correctas y no expone la contraseña', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'docente@test.edu', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.usuario.rol).toBe('DOCENTE');
    expect(res.body.usuario.passwordHash).toBeUndefined();
  });

  it('rechaza una contraseña incorrecta', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'docente@test.edu', password: 'otra-cosa' });
    expect(res.status).toBe(401);
  });

  it('RN15: el registro público siempre crea un Alumno aunque se envíe otro rol', async () => {
    const res = await api().post('/api/auth/registro').send({
      nombre: 'Nuevo Alumno', email: 'nuevo@test.edu', matricula: 'N-001', password: 'Segura123', rol: 'ADMIN',
    });
    expect(res.status).toBe(201);
    expect(res.body.usuario.rol).toBe('ALUMNO');
  });

  it('no permite registrar un correo duplicado', async () => {
    const res = await api().post('/api/auth/registro').send({
      nombre: 'Repetido', email: 'nuevo@test.edu', matricula: 'N-002', password: 'Segura123',
    });
    expect(res.status).toBe(409);
  });

  it('valida los datos del registro', async () => {
    const res = await api().post('/api/auth/registro').send({ nombre: 'x', email: 'no-es-correo', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
  });

  it('GET /api/auth/me requiere token', async () => {
    expect((await api().get('/api/auth/me')).status).toBe(401);
    expect((await api().get('/api/auth/me').set(auth('basura'))).status).toBe(401);
    const t = await token('alumno');
    const res = await api().get('/api/auth/me').set(auth(t));
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('alumno@test.edu');
  });

  it('RN16: un usuario desactivado no puede iniciar sesión ni usar su token', async () => {
    const t = await token('alumno2');
    await prisma.usuario.update({ where: { email: 'alumno2@test.edu' }, data: { activo: false } });
    const login = await api().post('/api/auth/login').send({ email: 'alumno2@test.edu', password: PASSWORD });
    expect(login.status).toBe(403);
    expect((await api().get('/api/auth/me').set(auth(t))).status).toBe(401);
  });
});
