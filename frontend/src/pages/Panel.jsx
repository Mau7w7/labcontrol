import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../components/useApi.js';
import { Alerta, Cargando, Tarjeta } from '../components/ui.jsx';

export default function Panel() {
  const { usuario } = useAuth();
  const { data, error, cargando } = useApi('/panel');

  return (
    <>
      <div className="encabezado">
        <div>
          <h1>Hola, {usuario.nombre.split(' ')[0]}</h1>
          <p className="muted">Resumen de LabControl</p>
        </div>
      </div>
      <Alerta>{error}</Alerta>
      {cargando || !data ? <Cargando /> : <Contenido rol={usuario.rol} d={data} />}
    </>
  );
}

function Contenido({ rol, d }) {
  if (rol === 'ALUMNO') {
    const e = d.solicitudesPorEstado;
    return (
      <>
        {d.atrasadas > 0 && <Alerta>Tienes {d.atrasadas} préstamo(s) vencido(s). Devuélvelos para poder solicitar más equipos.</Alerta>}
        <div className="datos">
          <Tarjeta titulo="Pendientes de autorización" valor={e.PENDIENTE} tono="ambar" />
          <Tarjeta titulo="Autorizadas (por recoger)" valor={e.AUTORIZADA} tono="verde" />
          <Tarjeta titulo="Equipos en mi poder" valor={e.ENTREGADA} tono="azul" />
          <Tarjeta titulo="Préstamos terminados" valor={e.DEVUELTA} />
        </div>
        <div className="acciones" style={{ marginTop: 16 }}>
          <Link className="btn" to="/catalogo">Solicitar equipo</Link>
          <Link className="btn btn-secundario" to="/mis-solicitudes">Ver mis solicitudes</Link>
        </div>
      </>
    );
  }
  if (rol === 'DOCENTE') {
    const e = d.solicitudesPorEstado;
    return (
      <>
        <div className="datos">
          <Tarjeta titulo="Por autorizar" valor={d.pendientesPorAutorizar} tono="ambar" />
          <Tarjeta titulo="Autorizadas" valor={(e.AUTORIZADA ?? 0) + (e.ENTREGADA ?? 0) + (e.DEVUELTA ?? 0)} tono="verde" />
          <Tarjeta titulo="Rechazadas" valor={e.RECHAZADA} tono="rojo" />
        </div>
        <div className="acciones" style={{ marginTop: 16 }}>
          <Link className="btn" to="/autorizaciones">Revisar solicitudes</Link>
        </div>
      </>
    );
  }
  const eq = d.equiposPorEstado;
  return (
    <>
      <h2>Operación</h2>
      <div className="datos">
        <Tarjeta titulo="Por entregar" valor={d.porEntregar} tono="verde" />
        <Tarjeta titulo="Préstamos activos" valor={d.activos} tono="azul" />
        <Tarjeta titulo="Préstamos atrasados" valor={d.atrasados} tono="rojo" />
        <Tarjeta titulo="Reportes de daño abiertos" valor={d.danosAbiertos} tono="ambar" />
        <Tarjeta titulo="Esperando autorización docente" valor={d.pendientesDeAutorizacion} />
      </div>
      <h2>Inventario</h2>
      <div className="datos">
        <Tarjeta titulo="Disponibles" valor={eq.DISPONIBLE} tono="verde" />
        <Tarjeta titulo="Prestados" valor={eq.PRESTADO} tono="azul" />
        <Tarjeta titulo="Dañados" valor={eq.DANADO} tono="rojo" />
        <Tarjeta titulo="Dados de baja" valor={eq.BAJA} />
      </div>
      {d.usuariosPorRol && (
        <>
          <h2>Usuarios activos</h2>
          <div className="datos">
            <Tarjeta titulo="Alumnos" valor={d.usuariosPorRol.ALUMNO} />
            <Tarjeta titulo="Docentes" valor={d.usuariosPorRol.DOCENTE} />
            <Tarjeta titulo="Encargados" valor={d.usuariosPorRol.ENCARGADO} />
            <Tarjeta titulo="Administradores" valor={d.usuariosPorRol.ADMIN} />
          </div>
        </>
      )}
      {d.masPrestados.length > 0 && (
        <>
          <h2>Equipos más prestados</h2>
          <div className="tabla-wrap">
            <table>
              <thead><tr><th>Código</th><th>Equipo</th><th>Préstamos</th></tr></thead>
              <tbody>
                {d.masPrestados.map((e) => (
                  <tr key={e.id}><td>{e.codigo}</td><td>{e.nombre}</td><td>{e.prestamos}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
