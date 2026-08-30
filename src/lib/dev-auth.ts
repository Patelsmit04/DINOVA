import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";

const DEV_COOKIE = "dinova-dev-session";

export function getDevSecret(): string {
  return process.env.DEV_SECRET_KEY?.trim() || "supersecret";
}

export async function hasDevSession(): Promise<boolean> {
  const secret = getDevSecret();
  const cookieStore = await cookies();
  return cookieStore.get(DEV_COOKIE)?.value === secret;
}

export async function verifyDevAccess(): Promise<boolean> {
  const secret = getDevSecret();
  const cookieStore = await cookies();
  const devCookie = cookieStore.get(DEV_COOKIE)?.value;

  return devCookie === secret;
}

export { DEV_COOKIE };
