import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Alerta, Campo } from '../components/ui.jsx';

export default function Registro() {
  const { usuario, registrarse } = useAuth();
  const [form, setForm] = useState({ nombre: '', matricula: '', email: '', password: '', confirmar: '' });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;
  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmar) return setError('Las contraseñas no coinciden');
    setEnviando(true);
    setError(null);
    try {
      const { confirmar, ...datos } = form;
      await registrarse(datos);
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
          <h1>Crear cuenta de alumno</h1>
          <p className="muted">Docentes y encargados reciben su cuenta del administrador.</p>
        </div>
        <Alerta onCerrar={() => setError(null)}>{error}</Alerta>
        <Campo label="Nombre completo"><input value={form.nombre} onChange={cambiar('nombre')} required minLength={3} /></Campo>
        <Campo label="Matrícula"><input value={form.matricula} onChange={cambiar('matricula')} required minLength={3} /></Campo>
        <Campo label="Correo"><input type="email" value={form.email} onChange={cambiar('email')} required /></Campo>
        <Campo label="Contraseña" ayuda="Mínimo 8 caracteres">
          <input type="password" value={form.password} onChange={cambiar('password')} required minLength={8} />
        </Campo>
        <Campo label="Confirmar contraseña">
          <input type="password" value={form.confirmar} onChange={cambiar('confirmar')} required />
        </Campo>
        <button className="btn" disabled={enviando}>{enviando ? 'Creando…' : 'Crear cuenta'}</button>
        <p className="muted">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
      </form>
    </div>
  );
}
