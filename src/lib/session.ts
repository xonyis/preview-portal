import { cookies } from "next/headers";

import { SESSION_COOKIE } from "@/lib/constants";
import { decryptSession, encryptSession, type SessionPayload } from "@/lib/session-token";

function cookieDomain() {
  const domain = process.env.COOKIE_DOMAIN?.trim();
  return domain || undefined;
}

function cookieBase() {
  return {
    httpOnly: true,
    secure: (process.env.APP_URL ?? "").startsWith("https://"),
    sameSite: "lax" as const,
    path: "/",
    ...(cookieDomain() ? { domain: cookieDomain() } : {}),
  };
}

export async function createSession(payload: SessionPayload) {
  const token = await encryptSession(payload);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    ...cookieBase(),
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function deleteSession() {
  const jar = await cookies();
  jar.delete({
    name: SESSION_COOKIE,
    ...cookieBase(),
  });
}

export async function getSession() {
  const jar = await cookies();
  return decryptSession(jar.get(SESSION_COOKIE)?.value);
}
