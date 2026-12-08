import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { etiqueta } from './ui.jsx';

// Menú según rol (matriz de actores, docs/matriz_actores.md)
const MENU = [
  { to: '/', texto: 'Panel', roles: ['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'] },
  { to: '/catalogo', texto: 'Catálogo', roles: ['ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN'] },
  { to: '/mis-solicitudes', texto: 'Mis solicitudes', roles: ['ALUMNO'] },
  { to: '/autorizaciones', texto: 'Autorizaciones', roles: ['DOCENTE'] },
  { to: '/prestamos', texto: 'Entregas y devoluciones', roles: ['ENCARGADO', 'ADMIN'] },
  { to: '/solicitudes', texto: 'Todas las solicitudes', roles: ['ENCARGADO', 'ADMIN'] },
  { to: '/danos', texto: 'Equipos dañados', roles: ['ENCARGADO', 'ADMIN'] },
  { to: '/historial', texto: 'Historial', roles: ['ENCARGADO', 'ADMIN'] },
  { to: '/inventario', texto: 'Inventario', roles: ['ADMIN'] },
  { to: '/usuarios', texto: 'Usuarios', roles: ['ADMIN'] },
];

export function Layout() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const salir = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="marca">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>LabControl</span>
        </div>
        <nav>
          {MENU.filter((m) => m.roles.includes(usuario.rol)).map((m) => (
            <NavLink key={m.to} to={m.to} end={m.to === '/'}>
              {m.texto}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-usuario">
          <strong>{usuario.nombre}</strong>
          <span className="muted">{etiqueta(usuario.rol)}</span>
          <button className="btn btn-secundario btn-sm" onClick={salir}>Cerrar sesión</button>
        </div>
      </aside>
      <main className="contenido">
        <Outlet />
      </main>
    </div>
  );
}
