import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import {
  setAdminSessionCookie,
  createSessionToken,
  ADMIN_COOKIE_NAME,
  getAdminCookieOptions,
  AdminRole,
  AdminSession,
} from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const { identifier, password } = body || {};

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Username/email and password are required." },
        { status: 400 }
      );
    }

    const cleanIdentifier = String(identifier).toLowerCase().trim();

    // Helper to build success response with cookie attached directly to response headers
    const buildSuccessResponse = (session: AdminSession, user: { id: string; name: string; email: string; role: string }) => {
      setAdminSessionCookie(session);
      const token = createSessionToken(session);
      const cookieOpts = getAdminCookieOptions();
      const response = NextResponse.json({ success: true, user });
      response.cookies.set(ADMIN_COOKIE_NAME, token, cookieOpts);
      return response;
    };

    // 1. Attempt Supabase Auth login if identifier resembles an email
    if (cleanIdentifier.includes("@")) {
      try {
        const supabase = createServerSupabaseClient();
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
          email: cleanIdentifier,
          password,
        });

        if (authError) {
          console.warn("[AUTH_SUPABASE_INFO]", `Supabase signIn notice for identifier: status ${authError.status}, message: ${authError.message}`);
        } else if (authData?.user) {
          // Find or associate with admin user in PostgreSQL
          let dbUser = await prisma.adminUser.findFirst({
            where: {
              OR: [
                { supabaseUserId: authData.user.id },
                { email: cleanIdentifier },
              ],
            },
          });

          if (!dbUser) {
            const restaurant = await prisma.restaurant.findFirst();
            if (restaurant) {
              dbUser = await prisma.adminUser.create({
                data: {
                  restaurantId: restaurant.id,
                  supabaseUserId: authData.user.id,
                  email: cleanIdentifier,
                  username: cleanIdentifier.split("@")[0],
                  name: authData.user.user_metadata?.name || "Desi Swaad Admin",
                  role: (authData.user.user_metadata?.role as AdminRole) || "OWNER",
                },
              });
            }
          } else if (!dbUser.supabaseUserId) {
            dbUser = await prisma.adminUser.update({
              where: { id: dbUser.id },
              data: { supabaseUserId: authData.user.id },
            });
          }

          if (dbUser) {
            const session: AdminSession = {
              userId: dbUser.id,
              email: dbUser.email,
              name: dbUser.name,
              role: (dbUser.role as AdminRole) || "OWNER",
              restaurantId: dbUser.restaurantId,
              supabaseUserId: authData.user.id,
            };

            return buildSuccessResponse(session, {
              id: dbUser.id,
              name: dbUser.name,
              email: dbUser.email,
              role: dbUser.role,
            });
          }
        }
      } catch (err: any) {
        // Sanitize log: log only code or name, never secret credentials
        console.warn("[AUTH_SUPABASE_EXCEPTION]", err?.code || err?.name || "Supabase connection error");
      }
    }

    // 2. Direct PostgreSQL fallback authentication with passwordHash
    let dbUser = null;
    try {
      dbUser = await prisma.adminUser.findFirst({
        where: {
          OR: [
            { email: cleanIdentifier },
            { username: cleanIdentifier },
          ],
        },
      });
    } catch (dbErr: any) {
      console.error("[AUTH_DATABASE_ERROR]", {
        name: dbErr?.name,
        code: dbErr?.code,
        message: dbErr?.message ? dbErr.message.split("\n")[0] : "Database query failed",
      });
      return NextResponse.json(
        { error: "Database connection error. Please verify server environment configuration." },
        { status: 500 }
      );
    }

    if (!dbUser || !dbUser.passwordHash) {
      return NextResponse.json(
        { error: "Invalid credentials. Please verify your login." },
        { status: 401 }
      );
    }

    const isMatch = await bcrypt.compare(password, dbUser.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid credentials. Please verify your login." },
        { status: 401 }
      );
    }

    const session: AdminSession = {
      userId: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: (dbUser.role as AdminRole) || "OWNER",
      restaurantId: dbUser.restaurantId,
      supabaseUserId: dbUser.supabaseUserId,
    };

    return buildSuccessResponse(session, {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
    });
  } catch (error: any) {
    // Sanitized server-side error logging: logs error type/message without credentials or keys
    console.error("[AUTH_LOGIN_FATAL]", {
      name: error?.name,
      code: error?.code,
      message: error?.message ? error.message.split("\n")[0] : "Unknown error",
    });
    return NextResponse.json(
      { error: "An unexpected error occurred during login." },
      { status: 500 }
    );
  }
}
