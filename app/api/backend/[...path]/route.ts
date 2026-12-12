import { connection } from "next/server";
import { clearRefresh, writeRefresh } from "@/lib/auth-cookie";
import { noStore, rejectCrossSite } from "@/lib/request-guard";
import { upstream } from "@/lib/upstream";

const ALLOWED = /^(admin|auth\/me|auth\/profile|auth\/change-password|auth\/logout-all|auth\/sessions)(\/|$)/;

function safePath(parts: string[]) {
  if (parts.length === 0 || parts.length > 6) return null;
  if (parts.some((part) => !/^[A-Za-z0-9_-]{1,80}$/.test(part))) return null;
  const path = parts.join("/");
  if (!ALLOWED.test(path)) return null;
  return path;
}

async function forward(request: Request, parts: string[]) {
  await connection();
  if (request.method !== "GET") {
    const blocked = rejectCrossSite(request);
    if (blocked) return blocked;
  }

  const path = safePath(parts);
  if (!path) return noStore({ success: false, message: "Unknown request.", code: "NOT_FOUND" }, 404);

  const authorization = request.headers.get("authorization") || "";
  if (!/^Bearer\s+\S+$/.test(authorization)) {
    return noStore({ success: false, message: "Sign in to continue.", code: "INVALID_TOKEN" }, 401);
  }

  const url = new URL(request.url);
  const query = url.searchParams.toString();
  const target = query ? `${path}?${query}` : path;
  const headers = { authorization };

  let body: string | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.text();
    if (body.length > 100_000) {
      return noStore({ success: false, message: "Request is too large.", code: "VALIDATION_ERROR" }, 413);
    }
  }

  let result;
  try {
    result = await upstream(target, { method: request.method, headers, body });
  } catch {
    return noStore({ success: false, message: "The survey API is not reachable.", code: "UPSTREAM" }, 503);
  }

  const data = result.body.data && !Array.isArray(result.body.data) ? result.body.data : null;
  if (data && typeof data.refreshToken === "string") {
    await writeRefresh(data.refreshToken);
    delete data.refreshToken;
  }
  if (data && data.loggedOut === true) await clearRefresh();

  return noStore(result.body, result.status);
}

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, context: Context) {
  const { path } = await context.params;
  return forward(request, path);
}

export async function POST(request: Request, context: Context) {
  const { path } = await context.params;
  return forward(request, path);
}

export async function PATCH(request: Request, context: Context) {
  const { path } = await context.params;
  return forward(request, path);
}

export async function DELETE(request: Request, context: Context) {
  const { path } = await context.params;
  return forward(request, path);
}
