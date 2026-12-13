import { createNeonAuth } from "@neondatabase/auth/next/server";

const baseUrl =
  process.env.NEON_AUTH_BASE_URL ||
  "https://ep-fancy-wildflower-bi6k898a.neonauth.c-5.ap-southeast-1.aws.neon.tech/neondb/auth";

const cookieSecret =
  process.env.NEON_AUTH_COOKIE_SECRET && process.env.NEON_AUTH_COOKIE_SECRET.length >= 32
    ? process.env.NEON_AUTH_COOKIE_SECRET
    : "shiny-salon-build-placeholder-secret-32chars-minimum";

export const auth = createNeonAuth({
  baseUrl,
  cookies: {
    secret: cookieSecret,
  },
});

export async function getServerBearerToken(): Promise<string | null> {
  try {
    const res = await (auth as any).token?.();
    if (res?.data?.token) return res.data.token as string;
  } catch {
    // Fallback below
  }
  try {
    const sess = await auth.getSession();
    const token = (sess as any)?.data?.session?.token;
    if (typeof token === "string" && token.includes(".")) return token;
  } catch {
    // Ignore
  }
  return null;
}
