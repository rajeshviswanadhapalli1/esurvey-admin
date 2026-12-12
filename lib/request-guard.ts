export function rejectCrossSite(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    return blocked();
  }
  if (!host || originHost !== host) return blocked();
  return null;
}

function blocked() {
  return Response.json(
    { success: false, message: "Request blocked.", code: "FORBIDDEN" },
    { status: 403, headers: { "cache-control": "no-store" } },
  );
}

export function noStore(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}
