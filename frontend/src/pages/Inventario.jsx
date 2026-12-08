import { useState } from 'react';
import { api, qs } from '../api/client.js';
import { useApi, useAccion } from '../components/useApi.js';
import { Alerta, Badge, Campo, Cargando, Modal, Vacio } from '../components/ui.jsx';

export default function Inventario() {
  const [tab, setTab] = useState('equipos');
  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Inventario</h1>
          <p className="muted">Alta, edición y baja de equipos; categorías y laboratorios.</p>
        </div>
      </div>
      <div className="tabs">
        {[['equipos', 'Equipos'], ['categorias', 'Categorías'], ['laboratorios', 'Laboratorios']].map(([v, t]) => (
          <button key={v} className={tab === v ? 'activo' : ''} onClick={() => setTab(v)}>{t}</button>
        ))}
      </div>
      {tab === 'equipos' && <Equipos />}
      {tab === 'categorias' && <CatalogoSimple url="/categorias" campoExtra={['descripcion', 'Descripción']} nombre="categoría" />}
      {tab === 'laboratorios' && <CatalogoSimple url="/laboratorios" campoExtra={['ubicacion', 'Ubicación']} nombre="laboratorio" />}
    </>
  );
}

function Equipos() {
  const [q, setQ] = useState('');
  const [incluirBaja, setIncluirBaja] = useState(false);
  const { data, error, cargando, recargar } = useApi(`/equipos${qs({ q, incluirBaja: incluirBaja || '' })}`);
  const [editando, setEditando] = useState(null); // {} = nuevo
  const [baja, setBaja] = useState(null);
  const [ok, setOk] = useState(null);
  const listo = (msg) => { setOk(msg); setEditando(null); setBaja(null); recargar(); };

  return (
    <>
      <div className="filtros">
        <Campo label="Buscar"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Código, nombre, marca" /></Campo>
        <label className="campo" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={incluirBaja} onChange={(e) => setIncluirBaja(e.target.checked)} style={{ width: 'auto' }} />
          Mostrar dados de baja
        </label>
        <button className="btn" onClick={() => setEditando({})}>Nuevo equipo</button>
      </div>
      <Alerta tipo="exito" onCerrar={() => setOk(null)}>{ok}</Alerta>
      <Alerta>{error}</Alerta>
      {cargando && !data ? <Cargando /> : data?.length === 0 ? <Vacio>No hay equipos.</Vacio> : (
        <div className="tabla-wrap">
          <table>
            <thead><tr><th>Código</th><th>Equipo</th><th>Serie</th><th>Categoría</th><th>Laboratorio</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {data?.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.codigo}</strong></td>
                  <td>{e.nombre}<br /><span className="muted">{[e.marca, e.modelo].filter(Boolean).join(' ')}</span></td>
                  <td>{e.numeroSerie ?? '—'}</td>
                  <td>{e.categoria.nombre}</td>
                  <td>{e.laboratorio.nombre}</td>
                  <td><Badge valor={e.estado} /></td>
                  <td>
                    {e.estado !== 'BAJA' && (
                      <div className="acciones">
                        <button className="btn btn-secundario btn-sm" onClick={() => setEditando(e)}>Editar</button>
                        <button className="btn btn-peligro btn-sm" onClick={() => setBaja(e)}>Dar de baja</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && <FormEquipo equipo={editando} onCerrar={() => setEditando(null)} onListo={listo} />}
      {baja && <FormBaja equipo={baja} onCerrar={() => setBaja(null)} onListo={listo} />}
    </>
  );
}

function FormEquipo({ equipo, onCerrar, onListo }) {
  const nuevo = !equipo.id;
  const { data: categorias } = useApi('/categorias');
  const { data: laboratorios } = useApi('/laboratorios');
  const accion = useAccion();
  const [f, setF] = useState({
    codigo: equipo.codigo ?? '', nombre: equipo.nombre ?? '', marca: equipo.marca ?? '', modelo: equipo.modelo ?? '',
    numeroSerie: equipo.numeroSerie ?? '', descripcion: equipo.descripcion ?? '',
    categoriaId: equipo.categoriaId ?? '', laboratorioId: equipo.laboratorioId ?? '',
  });
  const cambiar = (c) => (e) => setF({ ...f, [c]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    const datos = { ...f, categoriaId: Number(f.categoriaId), laboratorioId: Number(f.laboratorioId) };
    try {
      const r = await accion.ejecutar(() => (nuevo ? api.post('/equipos', datos) : api.patch(`/equipos/${equipo.id}`, datos)));
      onListo(`Equipo ${r.codigo} ${nuevo ? 'registrado' : 'actualizado'}.`);
    } catch { /* alerta */ }
  };

  return (
    <Modal titulo={nuevo ? 'Nuevo equipo' : `Editar ${equipo.codigo}`} onCerrar={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Alerta>{accion.error}</Alerta>
        <div className="fila">
          <Campo label="Código de inventario"><input value={f.codigo} onChange={cambiar('codigo')} required placeholder="LAP-010" /></Campo>
          <Campo label="Número de serie"><input value={f.numeroSerie} onChange={cambiar('numeroSerie')} /></Campo>
        </div>
        <Campo label="Nombre"><input value={f.nombre} onChange={cambiar('nombre')} required /></Campo>
        <div className="fila">
          <Campo label="Marca"><input value={f.marca} onChange={cambiar('marca')} /></Campo>
          <Campo label="Modelo"><input value={f.modelo} onChange={cambiar('modelo')} /></Campo>
        </div>
        <div className="fila">
          <Campo label="Categoría">
            <select value={f.categoriaId} onChange={cambiar('categoriaId')} required>
              <option value="">Selecciona</option>
              {categorias?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </Campo>
          <Campo label="Laboratorio">
            <select value={f.laboratorioId} onChange={cambiar('laboratorioId')} required>
              <option value="">Selecciona</option>
              {laboratorios?.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </select>
          </Campo>
        </div>
        <Campo label="Descripción"><textarea value={f.descripcion} onChange={cambiar('descripcion')} /></Campo>
        <div className="acciones">
          <button className="btn" disabled={accion.enviando}>Guardar</button>
          <button type="button" className="btn btn-secundario" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}

function FormBaja({ equipo, onCerrar, onListo }) {
  const accion = useAccion();
  const [motivo, setMotivo] = useState('');
  const enviar = async (e) => {
    e.preventDefault();
    try {
      await accion.ejecutar(() => api.post(`/equipos/${equipo.id}/baja`, { motivo }));
      onListo(`Equipo ${equipo.codigo} dado de baja.`);
    } catch { /* alerta */ }
  };
  return (
    <Modal titulo={`Dar de baja ${equipo.codigo}`} onCerrar={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Alerta>{accion.error}</Alerta>
        <p className="muted" style={{ margin: 0 }}>El equipo no se borra: queda en el historial con estado Baja y ya no se puede prestar.</p>
        <Campo label="Motivo"><textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} required minLength={3} /></Campo>
        <div className="acciones">
          <button className="btn btn-peligro" disabled={accion.enviando}>Dar de baja</button>
          <button type="button" className="btn btn-secundario" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}

function CatalogoSimple({ url, campoExtra: [extra, etiquetaExtra], nombre }) {
  const { data, error, cargando, recargar } = useApi(url);
  const accion = useAccion();
  const [f, setF] = useState({ nombre: '', [extra]: '' });
  const [editId, setEditId] = useState(null);
  const [ok, setOk] = useState(null);

  const guardar = async (e) => {
    e.preventDefault();
    try {
      await accion.ejecutar(() => (editId ? api.patch(`${url}/${editId}`, f) : api.post(url, f)));
      setOk(`${nombre[0].toUpperCase() + nombre.slice(1)} ${editId ? 'actualizada' : 'creada'}.`);
      setF({ nombre: '', [extra]: '' });
      setEditId(null);
      recargar();
    } catch { /* alerta */ }
  };
  const eliminar = async (item) => {
    if (!window.confirm(`¿Eliminar ${item.nombre}?`)) return;
    try {
      await accion.ejecutar(() => api.del(`${url}/${item.id}`));
      setOk(`${item.nombre} eliminado.`);
      recargar();
    } catch { /* alerta */ }
  };

  return (
    <>
      <form className="card filtros" onSubmit={guardar}>
        <Campo label="Nombre"><input value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} required minLength={2} /></Campo>
        <Campo label={etiquetaExtra}><input value={f[extra] ?? ''} onChange={(e) => setF({ ...f, [extra]: e.target.value })} /></Campo>
        <button className="btn" disabled={accion.enviando}>{editId ? 'Guardar cambios' : `Agregar ${nombre}`}</button>
        {editId && <button type="button" className="btn btn-secundario" onClick={() => { setEditId(null); setF({ nombre: '', [extra]: '' }); }}>Cancelar</button>}
      </form>
      <Alerta tipo="exito" onCerrar={() => setOk(null)}>{ok}</Alerta>
      <Alerta onCerrar={() => accion.setError(null)}>{error ?? accion.error}</Alerta>
      {cargando && !data ? <Cargando /> : (
        <div className="tabla-wrap">
          <table>
            <thead><tr><th>Nombre</th><th>{etiquetaExtra}</th><th>Equipos</th><th /></tr></thead>
            <tbody>
              {data?.map((item) => (
                <tr key={item.id}>
                  <td>{item.nombre}</td>
                  <td>{item[extra] ?? '—'}</td>
                  <td>{item._count.equipos}</td>
                  <td>
                    <div className="acciones">
                      <button className="btn btn-secundario btn-sm" onClick={() => { setEditId(item.id); setF({ nombre: item.nombre, [extra]: item[extra] ?? '' }); }}>Editar</button>
                      <button className="btn btn-peligro btn-sm" disabled={item._count.equipos > 0} title={item._count.equipos ? 'Tiene equipos asociados' : ''} onClick={() => eliminar(item)}>Eliminar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
