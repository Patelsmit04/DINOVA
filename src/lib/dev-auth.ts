import { cookies } from "next/headers";

const DEV_COOKIE = "dinova-dev-session";

export function getDevSecret(): string {
  const secret = process.env.DEV_SECRET_KEY?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("[SECURITY CRITICAL] DEV_SECRET_KEY environment variable is required in production mode.");
    }
    return "supersecret";
  }
  return secret;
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
