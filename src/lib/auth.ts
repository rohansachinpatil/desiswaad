import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";


export type AdminRole = "OWNER" | "MANAGER" | "CHEF" | "WAITER";

export interface AdminSession {
  userId: string;
  email: string;
  name: string;
  role: AdminRole;
  restaurantId: string;
  supabaseUserId?: string | null;
}

// Encode signed session token
export function createSessionToken(session: AdminSession): string {
  const payload = JSON.stringify({ ...session, iat: Date.now() });
  return Buffer.from(payload).toString("base64url");
}

export function parseSessionToken(token: string): AdminSession | null {
  try {
    const raw = Buffer.from(token, "base64url").toString("utf-8");
    const parsed = JSON.parse(raw);
    if (!parsed.userId || !parsed.email) return null;
    return parsed as AdminSession;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  // 1. Check Supabase Auth User via cookies
  try {
    const supabase = createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user && user.email) {
      const dbUser = await prisma.adminUser.findFirst({
        where: {
          OR: [
            { supabaseUserId: user.id },
            { email: user.email.toLowerCase() },
          ],
        },
      });

      if (dbUser) {
        return {
          userId: dbUser.id,
          email: dbUser.email,
          name: dbUser.name,
          role: (dbUser.role as AdminRole) || "OWNER",
          restaurantId: dbUser.restaurantId,
          supabaseUserId: user.id,
        };
      }
    }
  } catch (err) {
    // Supabase auth check fallback
  }

  // 2. Check session cookie
  const cookieStore = cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = parseSessionToken(token);
  if (!session) return null;

  // Verify user exists in PostgreSQL
  const dbUser = await prisma.adminUser.findUnique({
    where: { id: session.userId },
  });

  if (!dbUser) return null;

  return {
    userId: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    role: (dbUser.role as AdminRole) || "OWNER",
    restaurantId: dbUser.restaurantId,
    supabaseUserId: dbUser.supabaseUserId,
  };
}

export const ADMIN_COOKIE_NAME = "desiswaad_admin_session";

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  };
}

export function setAdminSessionCookie(session: AdminSession) {
  const token = createSessionToken(session);
  cookies().set(ADMIN_COOKIE_NAME, token, getAdminCookieOptions());
}

export function clearAdminSessionCookie() {
  cookies().delete(ADMIN_COOKIE_NAME);
}

export async function requireAdminRole(
  allowedRoles: AdminRole[]
): Promise<
  | { session: AdminSession; errorResponse?: undefined }
  | { session?: undefined; errorResponse: import("next/server").NextResponse }
> {
  const { NextResponse } = await import("next/server");
  const session = await getAdminSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in to the management portal." },
        { status: 401 }
      ),
    };
  }

  if (!allowedRoles.includes(session.role)) {
    return {
      errorResponse: NextResponse.json(
        {
          error: `Access forbidden. Role "${session.role}" does not have permission for this action. Required: ${allowedRoles.join(", ")}`,
        },
        { status: 403 }
      ),
    };
  }

  return { session };
}
