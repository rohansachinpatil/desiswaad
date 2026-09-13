import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { setAdminSessionCookie, AdminRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const { identifier, password } = await req.json();

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Username/email and password are required." },
        { status: 400 }
      );
    }

    const cleanIdentifier = identifier.toLowerCase().trim();

    // 1. Attempt Supabase Auth login first
    try {
      const supabase = createServerSupabaseClient();
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanIdentifier,
        password,
      });

      if (!authError && authData.user) {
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
          setAdminSessionCookie({
            userId: dbUser.id,
            email: dbUser.email,
            name: dbUser.name,
            role: (dbUser.role as AdminRole) || "OWNER",
            restaurantId: dbUser.restaurantId,
            supabaseUserId: authData.user.id,
          });

          return NextResponse.json({
            success: true,
            user: {
              id: dbUser.id,
              name: dbUser.name,
              email: dbUser.email,
              role: dbUser.role,
            },
          });
        }
      }
    } catch (err) {
      // Supabase Auth offline/placeholder fallback to database check
    }

    // 2. Direct PostgreSQL fallback authentication with passwordHash
    const dbUser = await prisma.adminUser.findFirst({
      where: {
        OR: [
          { email: cleanIdentifier },
          { username: cleanIdentifier },
        ],
      },
    });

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

    setAdminSessionCookie({
      userId: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: (dbUser.role as AdminRole) || "OWNER",
      restaurantId: dbUser.restaurantId,
      supabaseUserId: dbUser.supabaseUserId,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
      },
    });
  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during login." },
      { status: 500 }
    );
  }
}
