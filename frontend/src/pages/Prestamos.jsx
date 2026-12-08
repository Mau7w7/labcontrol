import { useState } from 'react';
import { api } from '../api/client.js';
import { useApi, useAccion } from '../components/useApi.js';
import { SolicitudCard } from '../components/SolicitudCard.jsx';
import { Alerta, Campo, Cargando, Modal, Vacio } from '../components/ui.jsx';

export default function Prestamos() {
  const [tab, setTab] = useState('entregar');
  const url = { entregar: '/prestamos/por-entregar', activos: '/prestamos/activos', atrasados: '/prestamos/activos?atrasados=true' }[tab];
  const { data, error, cargando, recargar } = useApi(url);
  const accion = useAccion();
  const [ok, setOk] = useState(null);
  const [recibiendo, setRecibiendo] = useState(null);

  const entregar = async (s) => {
    if (!window.confirm(`¿Confirmas la entrega de ${s.equipos.length} equipo(s) a ${s.alumno.nombre}?`)) return;
    try {
      await accion.ejecutar(() => api.post(`/prestamos/${s.id}/entrega`, {}));
      setOk(`Solicitud #${s.id} entregada.`);
      recargar();
    } catch { /* alerta */ }
  };

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Entregas y devoluciones</h1>
          <p className="muted">Entrega equipos de solicitudes autorizadas y registra su devolución.</p>
        </div>
      </div>
      <div className="tabs">
        {[['entregar', 'Por entregar'], ['activos', 'Préstamos activos'], ['atrasados', 'Atrasados']].map(([v, t]) => (
          <button key={v} className={tab === v ? 'activo' : ''} onClick={() => setTab(v)}>{t}</button>
        ))}
      </div>
      <Alerta tipo="exito" onCerrar={() => setOk(null)}>{ok}</Alerta>
      <Alerta onCerrar={() => accion.setError(null)}>{error ?? (!recibiendo && accion.error)}</Alerta>
      {cargando && !data ? <Cargando /> : data?.length === 0 ? <Vacio>No hay préstamos en esta sección.</Vacio> : (
        <div className="lista-solicitudes">
          {data?.map((s) => (
            <SolicitudCard key={s.id} s={s}>
              {s.estado === 'AUTORIZADA' && (
                <button className="btn btn-exito btn-sm" disabled={accion.enviando} onClick={() => entregar(s)}>Registrar entrega</button>
              )}
              {s.estado === 'ENTREGADA' && (
                <button className="btn btn-sm" onClick={() => setRecibiendo(s)}>Registrar devolución</button>
              )}
            </SolicitudCard>
          ))}
        </div>
      )}
      {recibiendo && (
        <Devolucion
          s={recibiendo}
          onCerrar={() => setRecibiendo(null)}
          onListo={(msg) => { setOk(msg); setRecibiendo(null); recargar(); }}
        />
      )}
    </>
  );
}

function Devolucion({ s, onCerrar, onListo }) {
  const accion = useAccion();
  const [equipos, setEquipos] = useState(
    s.equipos.map(({ equipo }) => ({ equipoId: equipo.id, codigo: equipo.codigo, nombre: equipo.nombre, condicion: 'BUENO', observaciones: '' })),
  );
  const [observaciones, setObservaciones] = useState('');
  const cambiar = (i, campo, valor) => setEquipos(equipos.map((e, j) => (i === j ? { ...e, [campo]: valor } : e)));

  const enviar = async (ev) => {
    ev.preventDefault();
    try {
      const r = await accion.ejecutar(() =>
        api.post(`/prestamos/${s.id}/devolucion`, {
          observaciones,
          equipos: equipos.map(({ equipoId, condicion, observaciones: o }) => ({ equipoId, condicion, observaciones: o })),
        }),
      );
      const danados = equipos.filter((e) => e.condicion === 'DANADO').length;
      onListo(
        `Devolución de la solicitud #${s.id} registrada${r.devueltaConAtraso ? ' (con atraso)' : ''}.` +
          (danados ? ` Se abrió ${danados} reporte(s) de daño.` : ''),
      );
    } catch { /* alerta */ }
  };

  return (
    <Modal titulo={`Devolución · solicitud #${s.id}`} onCerrar={onCerrar}>
      <form className="form" onSubmit={enviar}>
        <Alerta>{accion.error}</Alerta>
        <p className="muted" style={{ margin: 0 }}>Revisa cada equipo y registra su condición. Un equipo dañado queda fuera de préstamo con un reporte abierto.</p>
        {equipos.map((e, i) => (
          <div key={e.equipoId} className="card">
            <strong>{e.codigo}</strong> {e.nombre}
            <div className="fila" style={{ marginTop: 8 }}>
              <Campo label="Condición">
                <select value={e.condicion} onChange={(ev) => cambiar(i, 'condicion', ev.target.value)}>
                  <option value="BUENO">Buen estado</option>
                  <option value="DANADO">Dañado</option>
                </select>
              </Campo>
            </div>
            {e.condicion === 'DANADO' && (
              <Campo label="Descripción del daño">
                <textarea value={e.observaciones} onChange={(ev) => cambiar(i, 'observaciones', ev.target.value)} required minLength={5} />
              </Campo>
            )}
          </div>
        ))}
        <Campo label="Observaciones generales (opcional)">
          <input value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
        </Campo>
        <div className="acciones">
          <button className="btn" disabled={accion.enviando}>Registrar devolución</button>
          <button type="button" className="btn btn-secundario" onClick={onCerrar}>Cancelar</button>
        </div>
      </form>
    </Modal>
  );
}
