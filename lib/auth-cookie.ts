import { cookies } from "next/headers";

export const REFRESH_COOKIE = "esurvey_refresh";
const MAX_AGE = 90 * 24 * 60 * 60;

function options(maxAge = MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge,
  };
}

export async function readRefresh() {
  const store = await cookies();
  const value = store.get(REFRESH_COOKIE)?.value;
  return value && value.length >= 20 ? value : null;
}

export async function writeRefresh(token: string) {
  const store = await cookies();
  store.set(REFRESH_COOKIE, token, options());
}

export async function clearRefresh() {
  const store = await cookies();
  store.set(REFRESH_COOKIE, "", options(0));
}
