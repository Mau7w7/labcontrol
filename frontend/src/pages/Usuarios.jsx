import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api, qs } from '../api/client.js';
import { useApi, useAccion } from '../components/useApi.js';
import { Alerta, Badge, Campo, Cargando, Modal, Vacio, etiqueta, fmtFechaHora } from '../components/ui.jsx';

const ROLES = ['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'];

export default function Usuarios() {
  const { usuario: yo } = useAuth();
  const [f, setF] = useState({ q: '', rol: '' });
  const { data, error, cargando, recargar } = useApi(`/usuarios${qs(f)}`);
  const accion = useAccion();
  const [editando, setEditando] = useState(null);
  const [ok, setOk] = useState(null);

  const alternarActivo = async (u) => {
    try {
      await accion.ejecutar(() => api.patch(`/usuarios/${u.id}`, { activo: !u.activo }));
      setOk(`${u.nombre} ${u.activo ? 'desactivado' : 'activado'}.`);
      recargar();
    } catch { /* alerta */ }
  };

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Usuarios</h1>
          <p className="muted">Alta de docentes, encargados y administradores; roles y activación de cuentas.</p>
        </div>
        <button className="btn" onClick={() => setEditando({})}>Nuevo usuario</button>
      </div>
      <div className="filtros">
        <Campo label="Buscar"><input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Nombre, correo o matrícula" /></Campo>
        <Campo label="Rol">
          <select value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value })}>
            <option value="">Todos</option>
            {ROLES.map((r) => <option key={r} value={r}>{etiqueta(r)}</option>)}
          </select>
        </Campo>
      </div>
      <Alerta tipo="exito" onCerrar={() => setOk(null)}>{ok}</Alerta>
      <Alerta onCerrar={() => accion.setError(null)}>{error ?? accion.error}</Alerta>
      {cargando && !data ? <Cargando /> : data?.length === 0 ? <Vacio>Sin usuarios.</Vacio> : (
        <div className="tabla-wrap">
          <table>
            <thead><tr><th>Nombre</th><th>Correo</th><th>Matrícula</th><th>Rol</th><th>Estado</th><th>Alta</th><th /></tr></thead>
            <tbody>
              {data?.map((u) => (
                <tr key={u.id}>
                  <td>{u.nombre}</td>
                  <td>{u.email}</td>
                  <td>{u.matricula ?? '—'}</td>
                  <td><Badge valor={u.rol === 'ADMIN' ? 'admin' : 'x'}>{etiqueta(u.rol)}</Badge></td>
                  <td>{u.activo ? <Badge valor="DISPONIBLE">Activo</Badge> : <Badge valor="BAJA">Inactivo</Badge>}</td>
                  <td className="muted">{fmtFechaHora(u.creadoEn)}</td>
                  <td>
                    <div className="acciones">
                      <button className="btn btn-secundario btn-sm" onClick={() => setEditando(u)}>Editar</button>
                      {u.id !== yo.id && (
                        <button className={`btn btn-sm ${u.activo ? 'btn-peligro' : 'btn-exito'}`} disabled={accion.enviando} onClick={() => alternarActivo(u)}>
                          {u.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editando && (
        <FormUsuario u={editando} esYo={editando.id === yo.id} onCerrar={() => setEditando(null)}
          onListo={(msg) => { setOk(msg); setEditando(null); recargar(); }} />
      )}
    </>
  );
}

function FormUsuario({ u, esYo, onCerrar, onListo }) {
  const nuevo = !u.id;
  const accion = useAccion();
  const [f, setF] = useState({ nombre: u.nombre ?? '', email: u.email ?? '', matricula: u.matricula ?? '', rol: u.rol ?? 'DOCENTE', password: '' });
  const cambiar = (c) => (e) => setF({ ...f, [c]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    const datos = { ...f, matricula: f.matricula || null };
    if (!nuevo && !datos.password) delete datos.password;
    try {
      await accion.ejecutar(() => (nuevo ? api.post('/usuarios', datos) : api.patch(`/usuarios/${u.id}`, datos)));
      onListo(`Usuario ${datos.nombre} ${nuevo ? 'creado' : 'actualizado'}.`);
    } catch { /* alerta */ }
  };

  return (
    <Modal titulo={nuevo ? 'Nuevo usuario' : `Editar ${u.nombre}`} onCerrar={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Alerta>{accion.error}</Alerta>
        <Campo label="Nombre"><input value={f.nombre} onChange={cambiar('nombre')} required minLength={3} /></Campo>
        <Campo label="Correo"><input type="email" value={f.email} onChange={cambiar('email')} required /></Campo>
        <div className="fila">
          <Campo label="Rol">
            <select value={f.rol} onChange={cambiar('rol')} disabled={esYo}>
              {ROLES.map((r) => <option key={r} value={r}>{etiqueta(r)}</option>)}
            </select>
          </Campo>
          <Campo label="Matrícula (alumnos)"><input value={f.matricula} onChange={cambiar('matricula')} /></Campo>
        </div>
        <Campo label={nuevo ? 'Contraseña' : 'Nueva contraseña (opcional)'} ayuda="Mínimo 8 caracteres">
          <input type="password" value={f.password} onChange={cambiar('password')} required={nuevo} minLength={8} />
        </Campo>
        <div className="acciones">
          <button className="btn" disabled={accion.enviando}>Guardar</button>
          <button type="button" className="btn btn-secundario" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}
