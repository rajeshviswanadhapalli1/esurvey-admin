import { apiUrl } from "@/lib/api-origin";
import type { AdminUser } from "@/lib/types";

export class ApiClientError extends Error {
  status: number;
  code: string;
  fieldErrors: { field: string; message: string }[];

  constructor(status: number, code: string | undefined, message: string, fieldErrors?: { field: string; message: string }[]) {
    super(message);
    this.status = status;
    this.code = code || "UPSTREAM";
    this.fieldErrors = fieldErrors ?? [];
  }
}

type Envelope<T> = {
  success?: boolean;
  message?: string;
  code?: string;
  data?: T;
  errors?: { field: string; message: string }[];
  meta?: { page: number; limit: number; total: number; pages: number };
};

type Restore =
  | { kind: "ready"; user: AdminUser }
  | { kind: "anonymous" }
  | { kind: "disabled"; message: string }
  | { kind: "unavailable"; message: string; code?: string };

let accessToken: string | null = null;
let accessUntil = 0;
let refreshing: Promise<Restore> | null = null;
const sessionListeners = new Set<() => void>();

async function saveRefresh(refreshToken: string) {
  const response = await fetch("/api/auth/remember", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new ApiClientError(response.status, "INVALID_TOKEN", "Could not keep this sign-in on this browser.");
  }
}

export function onSessionEnd(listener: () => void) {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

export function rememberSession(data: { accessToken?: unknown; expiresIn?: unknown }) {
  if (typeof data.accessToken !== "string" || typeof data.expiresIn !== "number") return;
  accessToken = data.accessToken;
  accessUntil = Date.now() + data.expiresIn * 1000;
}

export function forgetSession() {
  accessToken = null;
  accessUntil = 0;
}

function endSession() {
  forgetSession();
  sessionListeners.forEach((listener) => listener());
}

async function readJson(response: Response) {
  try {
    return (await response.json()) as Envelope<Record<string, unknown>>;
  } catch {
    return {} as Envelope<Record<string, unknown>>;
  }
}

function roleOf(data: Record<string, unknown> | undefined) {
  const user = data?.user;
  if (!user || typeof user !== "object" || !("role" in user)) return "";
  return String(user.role);
}

async function restoreOnce(): Promise<Restore> {
  let response: Response;
  try {
    response = await fetch("/api/auth/session", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      cache: "no-store",
    });
  } catch {
    return { kind: "unavailable", message: "The survey API is not reachable.", code: "UPSTREAM" };
  }
  const json = await readJson(response);
  if (response.status === 401) {
    forgetSession();
    return { kind: "anonymous" };
  }
  if (response.status === 403 || json.code === "ACCOUNT_DISABLED") {
    forgetSession();
    return { kind: "disabled", message: json.message || "This account is disabled." };
  }
  if (!response.ok || !json.success || !json.data) {
    return { kind: "unavailable", message: json.message || "The survey API is not reachable.", code: json.code };
  }
  if (roleOf(json.data) !== "admin") {
    forgetSession();
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", cache: "no-store" }).catch(() => undefined);
    return { kind: "disabled", message: "This panel is only for admin accounts." };
  }
  rememberSession(json.data);
  const user = json.data.user;
  if (!user || typeof user !== "object") return { kind: "anonymous" };
  return { kind: "ready", user: user as AdminUser };
}

export function restoreSession() {
  if (!refreshing) {
    refreshing = restoreOnce().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

export async function login(email: string, password: string) {
  const response = await fetch(apiUrl("auth/login"), {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  const json = await readJson(response);
  if (!response.ok || !json.success || !json.data) {
    throw new ApiClientError(response.status, json.code, json.message || "Sign in failed.", json.errors);
  }
  if (roleOf(json.data) !== "admin") {
    const refreshToken = typeof json.data.refreshToken === "string" ? json.data.refreshToken : "";
    await fetch(apiUrl("auth/logout"), {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    }).catch(() => undefined);
    throw new ApiClientError(403, "FORBIDDEN", "This panel is only for admin accounts.");
  }
  const refreshToken = typeof json.data.refreshToken === "string" ? json.data.refreshToken : "";
  if (!refreshToken) {
    throw new ApiClientError(response.status, "INVALID_TOKEN", "Sign in did not return a session.");
  }
  await saveRefresh(refreshToken);
  rememberSession(json.data);
  return json.data.user as AdminUser;
}

export async function logout() {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", cache: "no-store" });
  } finally {
    forgetSession();
  }
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<Envelope<T>> {
  if (!accessToken || Date.now() > accessUntil - 20_000) {
    const restored = await restoreSession();
    if (restored.kind === "anonymous" || restored.kind === "disabled") {
      endSession();
      throw new ApiClientError(401, "SESSION_REVOKED", restored.kind === "disabled" ? restored.message : "Sign in again.");
    }
    if (restored.kind === "unavailable") {
      throw new ApiClientError(503, restored.code, restored.message);
    }
  }

  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${accessToken}`);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");

  const response = await fetch(apiUrl(path), {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
  const json = (await readJson(response)) as Envelope<T> & {
    data?: { accessToken?: unknown; expiresIn?: unknown; refreshToken?: unknown; loggedOut?: boolean };
  };

  if (response.status === 401 && json.code === "TOKEN_EXPIRED" && retry) {
    accessToken = null;
    return api<T>(path, init, false);
  }
  if (response.status === 401 && (json.code === "SESSION_REVOKED" || json.code === "INVALID_TOKEN")) {
    endSession();
  }
  if (json.data && typeof json.data === "object" && !Array.isArray(json.data)) {
    if ("accessToken" in json.data) rememberSession(json.data);
    if (typeof json.data.refreshToken === "string") {
      await saveRefresh(json.data.refreshToken).catch(() => undefined);
    }
    if (json.data.loggedOut) endSession();
  }
  if (!response.ok || json.success === false) {
    throw new ApiClientError(response.status, json.code, json.message || "Request failed.", json.errors);
  }
  return json;
}
