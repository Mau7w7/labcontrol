import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api, qs } from '../api/client.js';
import { useApi, useAccion } from '../components/useApi.js';
import { SolicitudCard } from '../components/SolicitudCard.jsx';
import { Alerta, Campo, Cargando, Vacio, etiqueta } from '../components/ui.jsx';

const ESTADOS = ['PENDIENTE', 'AUTORIZADA', 'ENTREGADA', 'DEVUELTA', 'RECHAZADA', 'CANCELADA'];

/** Alumno: sus solicitudes (puede cancelar). Encargado/Admin: todas, solo lectura. */
export default function Solicitudes({ titulo }) {
  const { usuario } = useAuth();
  const esAlumno = usuario.rol === 'ALUMNO';
  const [estado, setEstado] = useState('');
  const { data, error, cargando, recargar } = useApi(`/solicitudes${qs({ estado })}`);
  const accion = useAccion();
  const [ok, setOk] = useState(null);

  const cancelar = async (s) => {
    if (!window.confirm(`¿Cancelar la solicitud #${s.id}?`)) return;
    try {
      await accion.ejecutar(() => api.post(`/solicitudes/${s.id}/cancelar`));
      setOk(`Solicitud #${s.id} cancelada.`);
      recargar();
    } catch { /* se muestra en la alerta */ }
  };

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>{titulo}</h1>
          <p className="muted">{esAlumno ? 'Consulta el estado de tus préstamos.' : 'Consulta todas las solicitudes del sistema.'}</p>
        </div>
        {esAlumno && <Link className="btn" to="/catalogo">Nueva solicitud</Link>}
      </div>
      <div className="filtros">
        <Campo label="Estado">
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todos</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{etiqueta(e)}</option>)}
          </select>
        </Campo>
      </div>
      <Alerta tipo="exito" onCerrar={() => setOk(null)}>{ok}</Alerta>
      <Alerta onCerrar={() => accion.setError(null)}>{error ?? accion.error}</Alerta>
      {cargando && !data ? <Cargando /> : data?.length === 0 ? (
        <Vacio>No hay solicitudes{estado && ` en estado ${etiqueta(estado).toLowerCase()}`}.</Vacio>
      ) : (
        <div className="lista-solicitudes">
          {data?.map((s) => (
            <SolicitudCard key={s.id} s={s} mostrarAlumno={!esAlumno}>
              {esAlumno && ['PENDIENTE', 'AUTORIZADA'].includes(s.estado) && (
                <button className="btn btn-secundario btn-sm" disabled={accion.enviando} onClick={() => cancelar(s)}>
                  Cancelar
                </button>
              )}
            </SolicitudCard>
          ))}
        </div>
      )}
    </>
  );
}
