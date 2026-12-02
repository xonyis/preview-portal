import { SignJWT, jwtVerify } from "jose";

export type Role = "OWNER" | "CLIENT";

export type SessionPayload = {
  userId: string;
  email: string;
  role: Role;
};

function getKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    return null;
  }
  return new TextEncoder().encode(secret);
}

export async function encryptSession(payload: SessionPayload) {
  const key = getKey();
  if (!key) {
    throw new Error("SESSION_SECRET doit contenir au moins 32 caractères.");
  }

  return new SignJWT({ role: payload.role, email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);
}

export async function decryptSession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) {
    return null;
  }

  const key = getKey();
  if (!key) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    const userId = payload.sub;
    const email = payload.email;
    const role = payload.role === "OWNER" || payload.role === "CLIENT" ? payload.role : null;
    if (!userId || typeof email !== "string" || !role) {
      return null;
    }
    return { userId, email, role };
  } catch {
    return null;
  }
}
