import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useApi, useAccion } from '../components/useApi.js';
import { Alerta, Campo, diaISO } from '../components/ui.jsx';

export default function NuevaSolicitud() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { data: docentes } = useApi('/usuarios/docentes');
  const { enviando, error, setError, ejecutar } = useAccion();
  const [form, setForm] = useState({
    fechaInicio: state?.desde || diaISO(),
    fechaFin: state?.hasta || diaISO(),
    docenteId: '',
    motivo: '',
  });

  if (!state?.equipos?.length) return <Navigate to="/catalogo" replace />;
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    try {
      const s = await ejecutar(() =>
        api.post('/solicitudes', {
          equipoIds: state.equipos.map((x) => x.id),
          docenteId: Number(form.docenteId),
          fechaInicio: form.fechaInicio,
          fechaFin: form.fechaFin,
          motivo: form.motivo,
        }),
      );
      navigate(`/solicitudes/${s.id}`, { state: { mensaje: 'Solicitud enviada. Tu docente debe autorizarla.' } });
    } catch { /* el error se muestra en la alerta */ }
  };

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Nueva solicitud de préstamo</h1>
          <p className="muted">Máximo 3 equipos y 7 días. Tu docente debe autorizarla antes de recoger los equipos.</p>
        </div>
      </div>
      <form className="card form" onSubmit={enviar} style={{ maxWidth: 640 }}>
        <Alerta onCerrar={() => setError(null)}>{error}</Alerta>
        <div>
          <strong>Equipos seleccionados</strong>
          <ul>{state.equipos.map((e) => <li key={e.id}><strong>{e.codigo}</strong> {e.nombre}</li>)}</ul>
          <Link to="/catalogo">Cambiar selección</Link>
        </div>
        <div className="fila">
          <Campo label="Fecha de inicio">
            <input type="date" min={diaISO()} value={form.fechaInicio} onChange={cambiar('fechaInicio')} required />
          </Campo>
          <Campo label="Fecha de devolución">
            <input type="date" min={form.fechaInicio} value={form.fechaFin} onChange={cambiar('fechaFin')} required />
          </Campo>
        </div>
        <Campo label="Docente que autoriza">
          <select value={form.docenteId} onChange={cambiar('docenteId')} required>
            <option value="">Selecciona un docente</option>
            {docentes?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
          </select>
        </Campo>
        <Campo label="Motivo del préstamo">
          <textarea value={form.motivo} onChange={cambiar('motivo')} required minLength={5}
            placeholder="Ej. Práctica 4 de Redes, exposición del proyecto final…" />
        </Campo>
        <div className="acciones">
          <button className="btn" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar solicitud'}</button>
          <Link className="btn btn-secundario" to="/catalogo">Cancelar</Link>
        </div>
      </form>
    </>
  );
}
