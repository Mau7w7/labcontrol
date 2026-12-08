import { useState } from 'react';
import { Link } from 'react-router-dom';
import { qs } from '../api/client.js';
import { useApi } from '../components/useApi.js';
import { Alerta, Campo, Cargando, ETIQUETAS, Vacio, etiqueta, fmtFechaHora } from '../components/ui.jsx';

const TIPOS = Object.keys(ETIQUETAS).filter((k) => /^(EQUIPO_|SOLICITUD_|ENTREGA|DEVOLUCION|DANO_)/.test(k));

export default function Historial() {
  const [f, setF] = useState({ equipoId: '', tipo: '', desde: '', hasta: '' });
  const { data: equipos } = useApi('/equipos?incluirBaja=true');
  const { data, error, cargando } = useApi(`/historial${qs({ ...f, limite: 300 })}`);
  const cambiar = (c) => (e) => setF({ ...f, [c]: e.target.value });

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Historial de movimientos</h1>
          <p className="muted">Registro inmutable de altas, préstamos, devoluciones y daños.</p>
        </div>
      </div>
      <div className="filtros card">
        <Campo label="Equipo">
          <select value={f.equipoId} onChange={cambiar('equipoId')}>
            <option value="">Todos</option>
            {equipos?.map((e) => <option key={e.id} value={e.id}>{e.codigo} · {e.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Tipo">
          <select value={f.tipo} onChange={cambiar('tipo')}>
            <option value="">Todos</option>
            {TIPOS.map((t) => <option key={t} value={t}>{etiqueta(t)}</option>)}
          </select>
        </Campo>
        <Campo label="Desde"><input type="date" value={f.desde} onChange={cambiar('desde')} /></Campo>
        <Campo label="Hasta"><input type="date" value={f.hasta} onChange={cambiar('hasta')} /></Campo>
      </div>
      <Alerta>{error}</Alerta>
      {cargando && !data ? <Cargando /> : data?.length === 0 ? <Vacio>Sin movimientos con esos filtros.</Vacio> : (
        <div className="tabla-wrap">
          <table>
            <thead><tr><th>Fecha</th><th>Tipo</th><th>Descripción</th><th>Equipo</th><th>Solicitud</th><th>Usuario</th></tr></thead>
            <tbody>
              {data?.map((m) => (
                <tr key={m.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtFechaHora(m.creadoEn)}</td>
                  <td>{etiqueta(m.tipo)}</td>
                  <td>{m.descripcion}</td>
                  <td>{m.equipo?.codigo ?? '—'}</td>
                  <td>{m.solicitudId ? <Link to={`/solicitudes/${m.solicitudId}`}>#{m.solicitudId}</Link> : '—'}</td>
                  <td>{m.usuario.nombre}<br /><span className="muted">{etiqueta(m.usuario.rol)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
