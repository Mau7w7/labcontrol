// Componentes de interfaz reutilizables.
export const ETIQUETAS = {
  DISPONIBLE: 'Disponible', PRESTADO: 'Prestado', DANADO: 'Dañado', BAJA: 'Baja',
  PENDIENTE: 'Pendiente', AUTORIZADA: 'Autorizada', RECHAZADA: 'Rechazada', CANCELADA: 'Cancelada',
  ENTREGADA: 'Entregada', DEVUELTA: 'Devuelta', ABIERTO: 'Abierto', RESUELTO: 'Resuelto',
  BUENO: 'Bueno', REPARADO: 'Reparado',
  ALUMNO: 'Alumno', DOCENTE: 'Docente', ENCARGADO: 'Encargado', ADMIN: 'Administrador',
  EQUIPO_ALTA: 'Alta de equipo', EQUIPO_EDICION: 'Edición de equipo', EQUIPO_BAJA: 'Baja de equipo',
  SOLICITUD_CREADA: 'Solicitud creada', SOLICITUD_AUTORIZADA: 'Solicitud autorizada',
  SOLICITUD_RECHAZADA: 'Solicitud rechazada', SOLICITUD_CANCELADA: 'Solicitud cancelada',
  ENTREGA: 'Entrega', DEVOLUCION: 'Devolución', DANO_REPORTADO: 'Daño reportado', DANO_RESUELTO: 'Daño resuelto',
};
export const etiqueta = (v) => ETIQUETAS[v] ?? v;

export function Badge({ valor, children }) {
  return <span className={`badge badge-${String(valor).toLowerCase()}`}>{children ?? etiqueta(valor)}</span>;
}

export function Alerta({ tipo = 'error', children, onCerrar }) {
  if (!children) return null;
  return (
    <div className={`alerta alerta-${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onCerrar && <button className="btn-link" onClick={onCerrar} aria-label="Cerrar">×</button>}
    </div>
  );
}

export const Cargando = () => <p className="muted">Cargando…</p>;

export const Vacio = ({ children }) => <div className="vacio">{children}</div>;

export function Modal({ titulo, onCerrar, children }) {
  return (
    <div className="modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="modal-cabecera">
          <h3>{titulo}</h3>
          <button className="btn-link" onClick={onCerrar} aria-label="Cerrar">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Campo({ label, children, ayuda }) {
  return (
    <label className="campo">
      <span>{label}</span>
      {children}
      {ayuda && <small className="muted">{ayuda}</small>}
    </label>
  );
}

export function Tarjeta({ titulo, valor, tono }) {
  return (
    <div className={`tarjeta-dato ${tono ? `tono-${tono}` : ''}`}>
      <span className="tarjeta-valor">{valor ?? 0}</span>
      <span className="tarjeta-titulo">{titulo}</span>
    </div>
  );
}

// Formato de fechas: las fechas de préstamo son días (sin hora), por eso se leen en UTC.
export const fmtDia = (iso) =>
  iso ? new Date(iso).toLocaleDateString('es-MX', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const fmtFechaHora = (iso) =>
  iso ? new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

/** Fecha local de hoy + n días en formato YYYY-MM-DD (para inputs type=date). */
export function diaISO(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
