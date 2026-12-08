// Cliente HTTP: agrega el token JWT y convierte los errores del backend en excepciones con mensaje legible.
const TOKEN_KEY = 'labcontrol.token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(method, url, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = tokenStorage.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${url}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. ¿Está encendido el backend?');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // Sesión expirada o inválida: se avisa a la aplicación para volver al login
    if (res.status === 401 && token) window.dispatchEvent(new Event('labcontrol:sesion-expirada'));
    const detalle = data.details?.map?.((d) => d.mensaje && `${d.campo}: ${d.mensaje}`).filter(Boolean).join(' · ');
    throw new ApiError(res.status, [data.error ?? `Error ${res.status}`, detalle].filter(Boolean).join(' — '), data.details);
  }
  return data;
}

/** Convierte un objeto en query string, omitiendo valores vacíos. */
export function qs(params = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  patch: (url, body) => request('PATCH', url, body),
  del: (url) => request('DELETE', url),
};
