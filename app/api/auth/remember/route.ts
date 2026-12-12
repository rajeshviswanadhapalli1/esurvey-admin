import { connection } from "next/server";
import { writeRefresh } from "@/lib/auth-cookie";
import { noStore, rejectCrossSite } from "@/lib/request-guard";

export async function POST(request: Request) {
  await connection();
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;

  let refreshToken = "";
  try {
    const body = (await request.json()) as { refreshToken?: unknown };
    refreshToken = typeof body.refreshToken === "string" ? body.refreshToken.trim() : "";
  } catch {
    refreshToken = "";
  }

  if (refreshToken.length < 20 || refreshToken.length > 500) {
    return noStore({ success: false, message: "Sign in to continue.", code: "INVALID_TOKEN" }, 401);
  }

  await writeRefresh(refreshToken);
  return noStore({ success: true, message: "Session saved" });
}
