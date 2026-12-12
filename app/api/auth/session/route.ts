import { connection } from "next/server";
import { clearRefresh, readRefresh, writeRefresh } from "@/lib/auth-cookie";
import { noStore, rejectCrossSite } from "@/lib/request-guard";
import { upstream } from "@/lib/upstream";

export async function POST(request: Request) {
  await connection();
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;

  const refreshToken = await readRefresh();
  if (!refreshToken) {
    return noStore({ success: false, message: "Sign in to continue.", code: "INVALID_TOKEN" }, 401);
  }

  let result;
  try {
    result = await upstream("auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    return noStore({ success: false, message: "The survey API is not reachable.", code: "UPSTREAM" }, 503);
  }

  const data = result.body.data && !Array.isArray(result.body.data) ? result.body.data : null;
  const nextRefresh = typeof data?.refreshToken === "string" ? data.refreshToken : "";
  const role = data?.user && typeof data.user === "object" && data.user && "role" in data.user ? String(data.user.role) : "";

  if (result.status === 401 || !result.body.success || !data || !nextRefresh) {
    await clearRefresh();
    return noStore(
      { success: false, message: result.body.message || "Sign in to continue.", code: result.body.code || "INVALID_TOKEN" },
      401,
    );
  }

  if (result.body.code === "ACCOUNT_DISABLED" || role !== "admin") {
    try {
      await upstream("auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: nextRefresh }) });
    } catch {
      // Drop the browser cookie either way.
    }
    await clearRefresh();
    return noStore(
      {
        success: false,
        message: role === "admin" ? result.body.message || "This account is disabled." : "This panel is only for admin accounts.",
        code: result.body.code || "FORBIDDEN",
      },
      403,
    );
  }

  await writeRefresh(nextRefresh);
  return noStore({
    success: true,
    message: "Session restored",
    data: {
      user: data.user,
      accessToken: data.accessToken,
      expiresIn: data.expiresIn,
      tokenType: "Bearer",
    },
  });
}
