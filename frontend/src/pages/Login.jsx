import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Alerta, Campo } from '../components/ui.jsx';

// Cuentas del seed (backend/prisma/seed.js) para la demostración
const DEMO = [
  ['Alumno', 'alumno@labcontrol.edu'],
  ['Docente', 'docente@labcontrol.edu'],
  ['Encargado', 'encargado@labcontrol.edu'],
  ['Admin', 'admin@labcontrol.edu'],
];

export default function Login() {
  const { usuario, iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await iniciarSesion(email, password);
      navigate(location.state?.desde ?? '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="auth">
      <form className="card form" onSubmit={enviar}>
        <div>
          <h1><img src="/favicon.svg" alt="" width="32" height="32" /> LabControl</h1>
          <p className="muted">Inventario y préstamo de equipos de laboratorio</p>
        </div>
        <Alerta onCerrar={() => setError(null)}>{error}</Alerta>
        <Campo label="Correo">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </Campo>
        <Campo label="Contraseña">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Campo>
        <button className="btn" disabled={enviando}>{enviando ? 'Entrando…' : 'Iniciar sesión'}</button>
        <p className="muted">¿Eres alumno y no tienes cuenta? <Link to="/registro">Regístrate</Link></p>
        <div className="demo muted">
          Cuentas de prueba (contraseña <code>LabControl123</code>):
          <div>
            {DEMO.map(([rol, correo]) => (
              <button type="button" key={correo} className="btn btn-secundario btn-sm"
                onClick={() => { setEmail(correo); setPassword('LabControl123'); }}>
                {rol}
              </button>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
