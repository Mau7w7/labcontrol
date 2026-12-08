import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStorage } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUsuario(null);
  }, []);

  // Al recargar la página se recupera la sesión con el token guardado
  useEffect(() => {
    if (!tokenStorage.get()) {
      setCargando(false);
      return;
    }
    api.get('/auth/me').then(setUsuario).catch(logout).finally(() => setCargando(false));
  }, [logout]);

  useEffect(() => {
    window.addEventListener('labcontrol:sesion-expirada', logout);
    return () => window.removeEventListener('labcontrol:sesion-expirada', logout);
  }, [logout]);

  const iniciarSesion = async (email, password) => {
    const { token, usuario } = await api.post('/auth/login', { email, password });
    tokenStorage.set(token);
    setUsuario(usuario);
  };

  const registrarse = async (datos) => {
    const { token, usuario } = await api.post('/auth/registro', datos);
    tokenStorage.set(token);
    setUsuario(usuario);
  };

  return (
    <AuthContext.Provider value={{ usuario, cargando, iniciarSesion, registrarse, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
