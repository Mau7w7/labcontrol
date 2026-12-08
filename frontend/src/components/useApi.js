import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

/** Carga datos de un GET y expone recargar(); se vuelve a ejecutar cuando cambia la URL. */
export function useApi(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    if (!url) return;
    setCargando(true);
    setError(null);
    try {
      setData(await api.get(url));
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [url]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { data, error, cargando, recargar, setData };
}

/** Ejecuta una acción (POST/PATCH) controlando el estado "enviando" y el mensaje de error. */
export function useAccion() {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const ejecutar = async (fn) => {
    setEnviando(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setEnviando(false);
    }
  };
  return { enviando, error, setError, ejecutar };
}
