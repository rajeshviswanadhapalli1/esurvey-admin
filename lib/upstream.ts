import { API_ORIGIN } from "@/lib/api-origin";

export type UpstreamResult = {
  status: number;
  body: {
    success?: boolean;
    message?: string;
    code?: string;
    data?: Record<string, unknown> | unknown[] | null;
    errors?: { field: string; message: string }[];
    meta?: { page: number; limit: number; total: number; pages: number };
  };
};

export async function upstream(path: string, init: RequestInit = {}): Promise<UpstreamResult> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(`${API_ORIGIN}/api/v1/${path.replace(/^\//, "")}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  const text = await response.text();
  let body: UpstreamResult["body"] = {};
  if (text) {
    try {
      body = JSON.parse(text) as UpstreamResult["body"];
    } catch {
      body = { success: false, message: "The survey API returned an unreadable response.", code: "UPSTREAM" };
    }
  }
  return { status: response.status, body };
}
