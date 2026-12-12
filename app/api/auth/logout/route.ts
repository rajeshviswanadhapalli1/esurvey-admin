import { connection } from "next/server";
import { clearRefresh, readRefresh } from "@/lib/auth-cookie";
import { noStore, rejectCrossSite } from "@/lib/request-guard";
import { upstream } from "@/lib/upstream";

export async function POST(request: Request) {
  await connection();
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;

  const refreshToken = await readRefresh();
  if (refreshToken) {
    try {
      await upstream("auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) });
    } catch {
      // Clearing the cookie still ends this browser session.
    }
  }
  await clearRefresh();
  return noStore({ success: true, message: "Logged out" });
}
