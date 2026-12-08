import { Link } from 'react-router-dom';
import { Badge, fmtDia } from './ui.jsx';

/** Resumen de una solicitud de préstamo; "children" recibe los botones de acción. */
export function SolicitudCard({ s, children, mostrarAlumno = true }) {
  return (
    <article className="solicitud">
      <div className="solicitud-cab">
        <div>
          <h3>
            <Link to={`/solicitudes/${s.id}`}>Solicitud #{s.id}</Link>{' '}
            <Badge valor={s.estado} /> {s.atrasada && <Badge valor="atrasada">Atrasada</Badge>}
          </h3>
          <span className="muted">
            {fmtDia(s.fechaInicio)} → {fmtDia(s.fechaFin)}
            {mostrarAlumno && <> · Alumno: <strong>{s.alumno.nombre}</strong> ({s.alumno.matricula ?? s.alumno.email})</>}
            {' '}· Docente: {s.docente.nombre}
          </span>
        </div>
        {children && <div className="acciones">{children}</div>}
      </div>
      <ul>
        {s.equipos.map(({ equipo, condicionDevolucion }) => (
          <li key={equipo.id}>
            <strong>{equipo.codigo}</strong> {equipo.nombre}{' '}
            <span className="muted">({equipo.laboratorio.nombre})</span>{' '}
            {condicionDevolucion && <Badge valor={condicionDevolucion} />}
          </li>
        ))}
      </ul>
      <p className="muted" style={{ margin: 0 }}>Motivo: {s.motivo}</p>
      {s.motivoRechazo && <p style={{ margin: '6px 0 0', color: 'var(--rojo)' }}>Motivo del rechazo: {s.motivoRechazo}</p>}
    </article>
  );
}
