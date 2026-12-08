import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useApi } from '../components/useApi.js';
import { SolicitudCard } from '../components/SolicitudCard.jsx';
import { Alerta, Cargando, etiqueta, fmtFechaHora } from '../components/ui.jsx';

export default function SolicitudDetalle() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { data: s, error, cargando } = useApi(`/solicitudes/${id}`);

  return (
    <>
      <div className="encabezado">
        <h1>Detalle de la solicitud #{id}</h1>
        <button className="btn btn-secundario" onClick={() => navigate(-1)}>Volver</button>
      </div>
      <Alerta tipo="exito">{state?.mensaje}</Alerta>
      <Alerta>{error}</Alerta>
      {cargando ? <Cargando /> : s && (
        <>
          <SolicitudCard s={s} />
          <div className="datos" style={{ marginTop: 16 }}>
            <div className="card"><strong>Entregó</strong><br />{s.entregadoPor?.nombre ?? '—'}<br /><span className="muted">{fmtFechaHora(s.fechaEntrega)}</span></div>
            <div className="card"><strong>Recibió</strong><br />{s.recibidoPor?.nombre ?? '—'}<br /><span className="muted">{fmtFechaHora(s.fechaDevolucion)}</span></div>
            <div className="card"><strong>Observaciones</strong><br />{s.observaciones ?? '—'}</div>
          </div>
          <h2>Seguimiento</h2>
          <ul className="timeline card">
            {s.movimientos.map((m) => (
              <li key={m.id}>
                <strong>{etiqueta(m.tipo)}</strong> · <span className="muted">{fmtFechaHora(m.creadoEn)} · {m.usuario.nombre}</span>
                <br />{m.descripcion}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
