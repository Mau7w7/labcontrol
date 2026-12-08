import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../components/useApi.js';
import { qs } from '../api/client.js';
import { Alerta, Badge, Campo, Cargando, Modal, Vacio, diaISO, fmtDia } from '../components/ui.jsx';

const MAX_EQUIPOS = 3;

export default function Catalogo() {
  const { usuario } = useAuth();
  const esAlumno = usuario.rol === 'ALUMNO';
  const navigate = useNavigate();
  const [filtros, setFiltros] = useState({ q: '', categoriaId: '', laboratorioId: '', estado: '', desde: '', hasta: '' });
  const [seleccion, setSeleccion] = useState([]);
  const [detalleId, setDetalleId] = useState(null);

  const rangoValido = filtros.desde && filtros.hasta && filtros.hasta >= filtros.desde;
  const { data: equipos, error, cargando } = useApi(
    `/equipos${qs({ ...filtros, desde: rangoValido ? filtros.desde : '', hasta: rangoValido ? filtros.hasta : '' })}`,
  );
  const { data: categorias } = useApi('/categorias');
  const { data: laboratorios } = useApi('/laboratorios');

  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value });
  const alternar = (equipo) =>
    setSeleccion((sel) =>
      sel.some((e) => e.id === equipo.id) ? sel.filter((e) => e.id !== equipo.id)
        : sel.length < MAX_EQUIPOS ? [...sel, equipo] : sel,
    );
  const sePuedeElegir = (e) => (rangoValido ? e.disponibleEnRango : e.estado === 'DISPONIBLE' || e.estado === 'PRESTADO');

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Catálogo de equipos</h1>
          <p className="muted">
            {esAlumno ? 'Elige las fechas para ver la disponibilidad y selecciona hasta 3 equipos.' : 'Consulta el inventario y su disponibilidad.'}
          </p>
        </div>
      </div>

      <div className="filtros card">
        <Campo label="Buscar"><input placeholder="Nombre, código o marca" value={filtros.q} onChange={cambiar('q')} /></Campo>
        <Campo label="Categoría">
          <select value={filtros.categoriaId} onChange={cambiar('categoriaId')}>
            <option value="">Todas</option>
            {categorias?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Laboratorio">
          <select value={filtros.laboratorioId} onChange={cambiar('laboratorioId')}>
            <option value="">Todos</option>
            {laboratorios?.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Estado">
          <select value={filtros.estado} onChange={cambiar('estado')}>
            <option value="">Todos (sin bajas)</option>
            <option value="DISPONIBLE">Disponible</option>
            <option value="PRESTADO">Prestado</option>
            <option value="DANADO">Dañado</option>
          </select>
        </Campo>
        <Campo label="Desde"><input type="date" min={diaISO()} value={filtros.desde} onChange={cambiar('desde')} /></Campo>
        <Campo label="Hasta"><input type="date" min={filtros.desde || diaISO()} value={filtros.hasta} onChange={cambiar('hasta')} /></Campo>
      </div>

      <Alerta>{error}</Alerta>
      {cargando && !equipos ? <Cargando /> : equipos?.length === 0 ? <Vacio>No hay equipos con esos filtros.</Vacio> : (
        <div className="tabla-wrap">
          <table>
            <thead>
              <tr>
                {esAlumno && <th />}
                <th>Código</th><th>Equipo</th><th>Categoría</th><th>Laboratorio</th><th>Estado</th>
                {rangoValido && <th>En esas fechas</th>}
                <th />
              </tr>
            </thead>
            <tbody>
              {equipos?.map((e) => {
                const elegido = seleccion.some((s) => s.id === e.id);
                return (
                  <tr key={e.id} className={elegido ? 'seleccionada' : ''}>
                    {esAlumno && (
                      <td>
                        <input type="checkbox" aria-label={`Seleccionar ${e.codigo}`} checked={elegido}
                          disabled={!sePuedeElegir(e) || (!elegido && seleccion.length >= MAX_EQUIPOS)}
                          onChange={() => alternar(e)} style={{ width: 'auto' }} />
                      </td>
                    )}
                    <td><strong>{e.codigo}</strong></td>
                    <td>{e.nombre}<br /><span className="muted">{[e.marca, e.modelo].filter(Boolean).join(' ')}</span></td>
                    <td>{e.categoria.nombre}</td>
                    <td>{e.laboratorio.nombre}</td>
                    <td><Badge valor={e.estado} /></td>
                    {rangoValido && (
                      <td>{e.disponibleEnRango ? <Badge valor="DISPONIBLE" /> : <Badge valor="danado">No disponible</Badge>}</td>
                    )}
                    <td><button className="btn btn-secundario btn-sm" onClick={() => setDetalleId(e.id)}>Detalle</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {esAlumno && seleccion.length > 0 && (
        <div className="barra-seleccion">
          <span>
            {seleccion.length} de {MAX_EQUIPOS} equipos: {seleccion.map((e) => e.codigo).join(', ')}
            {!rangoValido && ' · Elige fechas para confirmar la disponibilidad'}
          </span>
          <div className="acciones">
            <button className="btn btn-secundario btn-sm" onClick={() => setSeleccion([])}>Limpiar</button>
            <button className="btn btn-exito btn-sm"
              onClick={() => navigate('/solicitudes/nueva', { state: { equipos: seleccion, desde: filtros.desde, hasta: filtros.hasta } })}>
              Continuar con la solicitud
            </button>
          </div>
        </div>
      )}

      {detalleId && <DetalleEquipo id={detalleId} onCerrar={() => setDetalleId(null)} />}
    </>
  );
}

function DetalleEquipo({ id, onCerrar }) {
  const { data: e, error } = useApi(`/equipos/${id}`);
  return (
    <Modal titulo={e ? `${e.codigo} · ${e.nombre}` : 'Equipo'} onCerrar={onCerrar}>
      <Alerta>{error}</Alerta>
      {!e ? <Cargando /> : (
        <div className="form">
          <div><Badge valor={e.estado} /></div>
          <p style={{ margin: 0 }}>
            <strong>Marca/modelo:</strong> {[e.marca, e.modelo].filter(Boolean).join(' ') || '—'}<br />
            <strong>Serie:</strong> {e.numeroSerie || '—'}<br />
            <strong>Categoría:</strong> {e.categoria.nombre}<br />
            <strong>Laboratorio:</strong> {e.laboratorio.nombre} {e.laboratorio.ubicacion && `(${e.laboratorio.ubicacion})`}
          </p>
          {e.descripcion && <p className="muted" style={{ margin: 0 }}>{e.descripcion}</p>}
          <div>
            <strong>Fechas ocupadas o solicitadas</strong>
            {e.compromisos.length === 0 ? <p className="muted">Sin préstamos próximos.</p> : (
              <ul>
                {e.compromisos.map((c) => (
                  <li key={c.id}>{fmtDia(c.fechaInicio)} → {fmtDia(c.fechaFin)} <Badge valor={c.estado} /></li>
                ))}
              </ul>
            )}
          </div>
          {e.reportesDano.length > 0 && <Alerta>Daño reportado: {e.reportesDano[0].descripcion}</Alerta>}
        </div>
      )}
    </Modal>
  );
}
