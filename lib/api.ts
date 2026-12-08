import { getSession, setSession } from "./session.ts";

const apiUrl = () => process.env.NEXT_PUBLIC_API_URL ?? `${location.protocol}//${location.hostname}:8082`;

export class ApiError extends Error {
  status: number;
  retryAfter: number;
  constructor(status: number, message: string, retryAfter = 0) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export async function request<T>(path: string, { method = "GET", body }: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = getSession()?.token;
  let res: Response;
  try {
    res = await fetch(apiUrl() + path, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network");
  }
  const envelope = await res.json().catch(() => null);
  if (res.status === 401 && token && getSession()?.token === token) setSession(null, true);
  if (!res.ok) throw new ApiError(res.status, envelope?.message ?? res.statusText, Number(res.headers.get("Retry-After")) || 0);
  return envelope?.data as T;
}

export function tooManyAttempts(error: unknown) {
  const seconds = error instanceof ApiError ? error.retryAfter : 0;
  return seconds ? `Muitas tentativas. Tente de novo em ${Math.ceil(seconds / 60)} min.` : "Muitas tentativas. Espere um pouco e tente de novo.";
}

export function errorMessage(error: unknown, byStatus: Record<number, string> = {}) {
  const status = error instanceof ApiError ? error.status : -1;
  if (byStatus[status]) return byStatus[status];
  if (status === 0) return "Sem conexão com o servidor.";
  if (status === 401) return "Sua sessão expirou. Entre de novo.";
  return "Algo deu errado. Tente novamente.";
}
