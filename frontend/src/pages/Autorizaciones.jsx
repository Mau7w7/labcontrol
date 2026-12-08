import { useState } from 'react';
import { api, qs } from '../api/client.js';
import { useApi, useAccion } from '../components/useApi.js';
import { SolicitudCard } from '../components/SolicitudCard.jsx';
import { Alerta, Campo, Cargando, Modal, Vacio } from '../components/ui.jsx';

export default function Autorizaciones() {
  const [tab, setTab] = useState('PENDIENTE');
  const { data, error, cargando, recargar } = useApi(`/solicitudes${qs({ estado: tab === 'TODAS' ? '' : tab })}`);
  const accion = useAccion();
  const [ok, setOk] = useState(null);
  const [rechazando, setRechazando] = useState(null);
  const [motivo, setMotivo] = useState('');

  const autorizar = async (s) => {
    try {
      await accion.ejecutar(() => api.post(`/solicitudes/${s.id}/autorizar`));
      setOk(`Solicitud #${s.id} autorizada. El alumno ya puede recoger los equipos.`);
      recargar();
    } catch { /* alerta */ }
  };

  const rechazar = async (e) => {
    e.preventDefault();
    try {
      await accion.ejecutar(() => api.post(`/solicitudes/${rechazando.id}/rechazar`, { motivo }));
      setOk(`Solicitud #${rechazando.id} rechazada.`);
      setRechazando(null);
      setMotivo('');
      recargar();
    } catch { /* alerta */ }
  };

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Autorización de préstamos</h1>
          <p className="muted">Solicitudes que tus alumnos dirigieron a ti.</p>
        </div>
      </div>
      <div className="tabs">
        {[['PENDIENTE', 'Por autorizar'], ['AUTORIZADA', 'Autorizadas'], ['RECHAZADA', 'Rechazadas'], ['TODAS', 'Todas']].map(([v, t]) => (
          <button key={v} className={tab === v ? 'activo' : ''} onClick={() => setTab(v)}>{t}</button>
        ))}
      </div>
      <Alerta tipo="exito" onCerrar={() => setOk(null)}>{ok}</Alerta>
      <Alerta onCerrar={() => accion.setError(null)}>{error ?? (!rechazando && accion.error)}</Alerta>
      {cargando && !data ? <Cargando /> : data?.length === 0 ? <Vacio>No hay solicitudes en esta sección.</Vacio> : (
        <div className="lista-solicitudes">
          {data?.map((s) => (
            <SolicitudCard key={s.id} s={s}>
              {s.estado === 'PENDIENTE' && (
                <>
                  <button className="btn btn-exito btn-sm" disabled={accion.enviando} onClick={() => autorizar(s)}>Autorizar</button>
                  <button className="btn btn-peligro btn-sm" disabled={accion.enviando} onClick={() => setRechazando(s)}>Rechazar</button>
                </>
              )}
            </SolicitudCard>
          ))}
        </div>
      )}
      {rechazando && (
        <Modal titulo={`Rechazar solicitud #${rechazando.id}`} onCerrar={() => setRechazando(null)}>
          <form className="form" onSubmit={rechazar}>
            <Alerta>{accion.error}</Alerta>
            <Campo label="Motivo del rechazo (lo verá el alumno)">
              <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} required minLength={5} autoFocus />
            </Campo>
            <div className="acciones">
              <button className="btn btn-peligro" disabled={accion.enviando}>Rechazar</button>
              <button type="button" className="btn btn-secundario" onClick={() => setRechazando(null)}>Cancelar</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
