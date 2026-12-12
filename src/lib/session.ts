import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_MAX_AGE, signToken, verifyToken, type SessionPayload } from "./token";

export async function createSession(p: SessionPayload) {
  const token = await signToken(p);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function readSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifyToken(token) : null;
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}
