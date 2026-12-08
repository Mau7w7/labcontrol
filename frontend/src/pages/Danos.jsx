import { useState } from 'react';
import { api, qs } from '../api/client.js';
import { useApi, useAccion } from '../components/useApi.js';
import { Alerta, Badge, Campo, Cargando, Modal, Vacio, etiqueta, fmtFechaHora } from '../components/ui.jsx';

export default function Danos() {
  const [estado, setEstado] = useState('ABIERTO');
  const { data, error, cargando, recargar } = useApi(`/danos${qs({ estado })}`);
  const [ok, setOk] = useState(null);
  const [reportando, setReportando] = useState(false);
  const [resolviendo, setResolviendo] = useState(null);

  const listo = (msg) => { setOk(msg); setReportando(false); setResolviendo(null); recargar(); };

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Control de equipos dañados</h1>
          <p className="muted">Reporta daños de equipos en el laboratorio y registra su reparación o baja.</p>
        </div>
        <button className="btn" onClick={() => setReportando(true)}>Reportar daño</button>
      </div>
      <div className="tabs">
        {[['ABIERTO', 'Abiertos'], ['RESUELTO', 'Resueltos'], ['', 'Todos']].map(([v, t]) => (
          <button key={t} className={estado === v ? 'activo' : ''} onClick={() => setEstado(v)}>{t}</button>
        ))}
      </div>
      <Alerta tipo="exito" onCerrar={() => setOk(null)}>{ok}</Alerta>
      <Alerta>{error}</Alerta>
      {cargando && !data ? <Cargando /> : data?.length === 0 ? <Vacio>No hay reportes en esta sección.</Vacio> : (
        <div className="tabla-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Equipo</th><th>Descripción</th><th>Origen</th><th>Reportó</th><th>Estado</th><th /></tr>
            </thead>
            <tbody>
              {data?.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td><strong>{r.equipo.codigo}</strong><br />{r.equipo.nombre}<br /><Badge valor={r.equipo.estado} /></td>
                  <td>{r.descripcion}{r.notasResolucion && <><br /><span className="muted">Resolución: {r.notasResolucion}</span></>}</td>
                  <td>{r.solicitud ? <>Devolución de #{r.solicitud.id}<br /><span className="muted">{r.solicitud.alumno.nombre}</span></> : 'Revisión en laboratorio'}</td>
                  <td>{r.reportadoPor.nombre}<br /><span className="muted">{fmtFechaHora(r.creadoEn)}</span></td>
                  <td><Badge valor={r.estado} />{r.resolucion && <><br /><Badge valor={r.resolucion} /></>}</td>
                  <td>{r.estado === 'ABIERTO' && <button className="btn btn-sm" onClick={() => setResolviendo(r)}>Resolver</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {reportando && <Reportar onCerrar={() => setReportando(false)} onListo={listo} />}
      {resolviendo && <Resolver r={resolviendo} onCerrar={() => setResolviendo(null)} onListo={listo} />}
    </>
  );
}

function Reportar({ onCerrar, onListo }) {
  const { data: equipos } = useApi('/equipos?estado=DISPONIBLE');
  const accion = useAccion();
  const [equipoId, setEquipoId] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const enviar = async (e) => {
    e.preventDefault();
    try {
      const r = await accion.ejecutar(() => api.post('/danos', { equipoId: Number(equipoId), descripcion }));
      onListo(`Daño reportado en ${r.equipo.codigo}. El equipo queda fuera de préstamo.`);
    } catch { /* alerta */ }
  };
  return (
    <Modal titulo="Reportar daño" onCerrar={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Alerta>{accion.error}</Alerta>
        <Campo label="Equipo (solo equipos en el laboratorio)">
          <select value={equipoId} onChange={(e) => setEquipoId(e.target.value)} required>
            <option value="">Selecciona un equipo</option>
            {equipos?.map((e) => <option key={e.id} value={e.id}>{e.codigo} · {e.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Descripción del daño">
          <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} required minLength={5} />
        </Campo>
        <div className="acciones">
          <button className="btn" disabled={accion.enviando}>Reportar</button>
          <button type="button" className="btn btn-secundario" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}

function Resolver({ r, onCerrar, onListo }) {
  const accion = useAccion();
  const [resolucion, setResolucion] = useState('REPARADO');
  const [notas, setNotas] = useState('');
  const enviar = async (e) => {
    e.preventDefault();
    try {
      await accion.ejecutar(() => api.post(`/danos/${r.id}/resolver`, { resolucion, notas }));
      onListo(`Reporte #${r.id} resuelto: ${r.equipo.codigo} ${resolucion === 'BAJA' ? 'dado de baja' : 'vuelve a estar disponible'}.`);
    } catch { /* alerta */ }
  };
  return (
    <Modal titulo={`Resolver reporte #${r.id} · ${r.equipo.codigo}`} onCerrar={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Alerta>{accion.error}</Alerta>
        <p className="muted" style={{ margin: 0 }}>{r.descripcion}</p>
        <Campo label="Resolución">
          <select value={resolucion} onChange={(e) => setResolucion(e.target.value)}>
            <option value="REPARADO">{etiqueta('REPARADO')}: el equipo vuelve a estar disponible</option>
            <option value="BAJA">Irreparable: dar de baja el equipo</option>
          </select>
        </Campo>
        <Campo label="Notas (qué se hizo)">
          <textarea value={notas} onChange={(e) => setNotas(e.target.value)} required minLength={3} />
        </Campo>
        <div className="acciones">
          <button className={`btn ${resolucion === 'BAJA' ? 'btn-peligro' : 'btn-exito'}`} disabled={accion.enviando}>Resolver</button>
          <button type="button" className="btn btn-secundario" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}
