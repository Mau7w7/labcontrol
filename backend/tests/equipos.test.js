import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { api, limpiarBD, crearUsuarios, crearCatalogo, tokens, auth, prisma, fecha } from './helpers.js';

describe('Catálogo, inventario y disponibilidad (T04)', () => {
  let t, u, cat;
  beforeAll(async () => {
    await limpiarBD();
    u = await crearUsuarios();
    cat = await crearCatalogo(3);
    t = await tokens();
  });
  afterAll(() => prisma.$disconnect());

  it('todos los roles consultan el catálogo', async () => {
    for (const rol of ['alumno', 'docente', 'encargado', 'admin']) {
      const res = await api().get('/api/equipos').set(auth(t[rol]));
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(3);
      expect(res.body[0].categoria.nombre).toBe('Laptops');
    }
  });

  it('filtra por texto y por estado', async () => {
    const res = await api().get('/api/equipos?q=eq-2').set(auth(t.alumno));
    expect(res.body.map((e) => e.codigo)).toEqual(['EQ-2']);
    const prestados = await api().get('/api/equipos?estado=PRESTADO').set(auth(t.alumno));
    expect(prestados.body).toHaveLength(0);
  });

  it('solo el administrador da de alta equipos y queda en el historial', async () => {
    const nuevo = { codigo: 'pro-9', nombre: 'Proyector', categoriaId: cat.categoria.id, laboratorioId: cat.laboratorio.id };
    expect((await api().post('/api/equipos').set(auth(t.encargado)).send(nuevo)).status).toBe(403);
    const res = await api().post('/api/equipos').set(auth(t.admin)).send(nuevo);
    expect(res.status).toBe(201);
    expect(res.body.codigo).toBe('PRO-9');
    expect(res.body.estado).toBe('DISPONIBLE');
    const movs = await prisma.movimiento.findMany({ where: { equipoId: res.body.id } });
    expect(movs.map((m) => m.tipo)).toEqual(['EQUIPO_ALTA']);
  });

  it('no permite códigos de inventario duplicados', async () => {
    const res = await api().post('/api/equipos').set(auth(t.admin))
      .send({ codigo: 'EQ-1', nombre: 'Copia', categoriaId: cat.categoria.id, laboratorioId: cat.laboratorio.id });
    expect(res.status).toBe(409);
  });

  it('rechaza una categoría inexistente', async () => {
    const res = await api().post('/api/equipos').set(auth(t.admin))
      .send({ codigo: 'X-1', nombre: 'X', categoriaId: 999, laboratorioId: cat.laboratorio.id });
    expect(res.status).toBe(400);
  });

  it('el administrador edita un equipo pero no su estado', async () => {
    const id = cat.equipos[0].id;
    const res = await api().patch(`/api/equipos/${id}`).set(auth(t.admin)).send({ marca: 'Dell', estado: 'BAJA' });
    expect(res.status).toBe(200);
    expect(res.body.marca).toBe('Dell');
    expect(res.body.estado).toBe('DISPONIBLE');
  });

  it('RN05: la disponibilidad detecta traslapes con préstamos autorizados', async () => {
    const equipo = cat.equipos[1];
    await prisma.solicitud.create({
      data: {
        alumnoId: u.alumno.id, docenteId: u.docente.id, motivo: 'Práctica', estado: 'AUTORIZADA',
        fechaInicio: new Date(fecha(2)), fechaFin: new Date(fecha(4)),
        equipos: { create: [{ equipoId: equipo.id }] },
      },
    });
    const ocupado = await api().get(`/api/equipos/${equipo.id}/disponibilidad?desde=${fecha(3)}&hasta=${fecha(5)}`).set(auth(t.alumno));
    expect(ocupado.body.disponible).toBe(false);
    expect(ocupado.body.conflictos).toHaveLength(1);

    const libre = await api().get(`/api/equipos/${equipo.id}/disponibilidad?desde=${fecha(5)}&hasta=${fecha(6)}`).set(auth(t.alumno));
    expect(libre.body.disponible).toBe(true);

    const lista = await api().get(`/api/equipos?desde=${fecha(3)}&hasta=${fecha(3)}`).set(auth(t.alumno));
    const marca = Object.fromEntries(lista.body.map((e) => [e.codigo, e.disponibleEnRango]));
    expect(marca['EQ-2']).toBe(false);
    expect(marca['EQ-1']).toBe(true);
  });

  it('valida que el rango de fechas sea coherente', async () => {
    const res = await api().get(`/api/equipos/1/disponibilidad?desde=${fecha(5)}&hasta=${fecha(2)}`).set(auth(t.alumno));
    expect(res.status).toBe(400);
  });

  it('RN13: no se da de baja un equipo comprometido, pero sí uno libre', async () => {
    const comprometido = await api().post(`/api/equipos/${cat.equipos[1].id}/baja`).set(auth(t.admin)).send({ motivo: 'Obsoleto' });
    expect(comprometido.status).toBe(409);

    const libre = await api().post(`/api/equipos/${cat.equipos[2].id}/baja`).set(auth(t.admin)).send({ motivo: 'Obsoleto' });
    expect(libre.status).toBe(200);
    expect(libre.body.estado).toBe('BAJA');

    // Los equipos dados de baja no aparecen en el catálogo por defecto
    const lista = await api().get('/api/equipos').set(auth(t.alumno));
    expect(lista.body.find((e) => e.id === cat.equipos[2].id)).toBeUndefined();
    const todos = await api().get('/api/equipos?incluirBaja=true').set(auth(t.admin));
    expect(todos.body.find((e) => e.id === cat.equipos[2].id)).toBeDefined();
  });

  it('categorías y laboratorios: lectura para todos, escritura solo admin', async () => {
    expect((await api().get('/api/categorias').set(auth(t.alumno))).status).toBe(200);
    expect((await api().post('/api/categorias').set(auth(t.alumno)).send({ nombre: 'Cables' })).status).toBe(403);
    const nueva = await api().post('/api/categorias').set(auth(t.admin)).send({ nombre: 'Cables' });
    expect(nueva.status).toBe(201);
    expect((await api().delete(`/api/categorias/${nueva.body.id}`).set(auth(t.admin))).status).toBe(204);
    // No se elimina una categoría con equipos
    expect((await api().delete(`/api/categorias/${cat.categoria.id}`).set(auth(t.admin))).status).toBe(409);
    const lab = await api().post('/api/laboratorios').set(auth(t.admin)).send({ nombre: 'Lab Redes', ubicacion: 'Edificio A' });
    expect(lab.status).toBe(201);
  });
});
