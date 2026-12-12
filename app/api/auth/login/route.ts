import { connection } from "next/server";
import { clearRefresh, writeRefresh } from "@/lib/auth-cookie";
import { noStore, rejectCrossSite } from "@/lib/request-guard";
import { upstream } from "@/lib/upstream";

export async function POST(request: Request) {
  await connection();
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;

  let email = "";
  let password = "";
  try {
    const body = (await request.json()) as { email?: unknown; password?: unknown };
    email = typeof body.email === "string" ? body.email : "";
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return noStore({ success: false, message: "Enter your email and password.", code: "VALIDATION_ERROR" }, 422);
  }

  let result;
  try {
    result = await upstream("auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return noStore({ success: false, message: "The survey API is not reachable.", code: "UPSTREAM" }, 503);
  }

  const data = result.body.data && !Array.isArray(result.body.data) ? result.body.data : null;
  const refreshToken = typeof data?.refreshToken === "string" ? data.refreshToken : "";
  const role = data?.user && typeof data.user === "object" && data.user && "role" in data.user ? String(data.user.role) : "";

  if (!result.body.success || !data || !refreshToken) {
    return noStore(
      {
        success: false,
        message: result.body.message || "Sign in failed.",
        code: result.body.code,
        errors: result.body.errors,
      },
      result.status || 401,
    );
  }

  if (role !== "admin") {
    try {
      await upstream("auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) });
    } catch {
      // The browser never receives this token.
    }
    await clearRefresh();
    return noStore(
      { success: false, message: "This panel is only for admin accounts.", code: "FORBIDDEN" },
      403,
    );
  }

  await writeRefresh(refreshToken);
  return noStore({
    success: true,
    message: "Login successful",
    data: {
      user: data.user,
      accessToken: data.accessToken,
      expiresIn: data.expiresIn,
      tokenType: "Bearer",
    },
  });
}
