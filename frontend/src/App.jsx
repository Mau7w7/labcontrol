import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Registro from './pages/Registro.jsx';
import Panel from './pages/Panel.jsx';
import Catalogo from './pages/Catalogo.jsx';
import NuevaSolicitud from './pages/NuevaSolicitud.jsx';
import Solicitudes from './pages/Solicitudes.jsx';
import SolicitudDetalle from './pages/SolicitudDetalle.jsx';
import Autorizaciones from './pages/Autorizaciones.jsx';
import Prestamos from './pages/Prestamos.jsx';
import Danos from './pages/Danos.jsx';
import Historial from './pages/Historial.jsx';
import Inventario from './pages/Inventario.jsx';
import Usuarios from './pages/Usuarios.jsx';

const OPERATIVOS = ['ENCARGADO', 'ADMIN'];
const solo = (roles, elemento) => <ProtectedRoute roles={roles}>{elemento}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Panel />} />
        <Route path="catalogo" element={<Catalogo />} />
        <Route path="solicitudes/nueva" element={solo(['ALUMNO'], <NuevaSolicitud />)} />
        <Route path="mis-solicitudes" element={solo(['ALUMNO'], <Solicitudes titulo="Mis solicitudes" />)} />
        <Route path="solicitudes" element={solo(OPERATIVOS, <Solicitudes titulo="Todas las solicitudes" />)} />
        <Route path="solicitudes/:id" element={<SolicitudDetalle />} />
        <Route path="autorizaciones" element={solo(['DOCENTE'], <Autorizaciones />)} />
        <Route path="prestamos" element={solo(OPERATIVOS, <Prestamos />)} />
        <Route path="danos" element={solo(OPERATIVOS, <Danos />)} />
        <Route path="historial" element={solo(OPERATIVOS, <Historial />)} />
        <Route path="inventario" element={solo(['ADMIN'], <Inventario />)} />
        <Route path="usuarios" element={solo(['ADMIN'], <Usuarios />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
