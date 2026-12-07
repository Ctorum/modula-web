import { getSession, setSession } from "./session.ts";

const apiUrl = () => process.env.NEXT_PUBLIC_API_URL ?? `${location.protocol}//${location.hostname}:8082`;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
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
  if (!res.ok) throw new ApiError(res.status, envelope?.message ?? res.statusText);
  return envelope?.data as T;
}

export function errorMessage(error: unknown, byStatus: Record<number, string> = {}) {
  const status = error instanceof ApiError ? error.status : -1;
  if (byStatus[status]) return byStatus[status];
  if (status === 0) return "Sem conexão com o servidor.";
  if (status === 401) return "Sua sessão expirou. Entre de novo.";
  return "Algo deu errado. Tente novamente.";
}
