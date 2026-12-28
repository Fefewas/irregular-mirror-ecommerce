import { clearAdminToken, getAdminToken } from "../storage/session";

const API_URL = import.meta.env.VITE_API_URL;

type ApiErrorBody = {
  message?: string;
  error?: { message?: string };
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type ApiFetchOptions = RequestInit & {
  /** Envía el JWT de administrador y cierra la sesión si la API lo rechaza. */
  auth?: boolean;
};

export async function apiFetch<T>(
  endpoint: string,
  { auth = false, ...options }: ApiFetchOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  // Con FormData el navegador pone el Content-Type y su separador.
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = auth ? getAdminToken() : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });

  if (auth && response.status === 401) clearAdminToken();

  // 204 no trae cuerpo y response.json() fallaría.
  if (response.status === 204) return undefined as T;

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    // Un proxy o una caída pueden responder HTML o texto.
    throw new ApiError(
      response.status,
      "El servidor no respondió correctamente. Intenta nuevamente.",
    );
  }

  if (!response.ok) {
    const body = data as ApiErrorBody | null;
    throw new ApiError(
      response.status,
      body?.error?.message || body?.message || "Error en la peticion",
    );
  }

  return data as T;
}
