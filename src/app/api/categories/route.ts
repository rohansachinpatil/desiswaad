import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { displayOrder: "asc" },
      include: {
        _count: {
          select: { menuItems: true },
        },
      },
    });

    return NextResponse.json({ categories });
  } catch (error: any) {
    console.error("Error fetching categories:", error);
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized. Staff login required." }, { status: 401 });
    }

    if (!["OWNER", "MANAGER"].includes(admin.role)) {
      return NextResponse.json(
        { error: `Role "${admin.role}" is not authorized to create categories.` },
        { status: 403 }
      );
    }

    const { name, icon } = await req.json();
    if (!name) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    const count = await prisma.category.count();

    const category = await prisma.category.create({
      data: {
        restaurantId: admin.restaurantId,
        name: name.trim(),
        slug,
        icon: icon || "🍽️",
        displayOrder: count + 1,
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    console.error("Error creating category:", error);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized. Staff login required." }, { status: 401 });
    }

    if (!["OWNER", "MANAGER"].includes(admin.role)) {
      return NextResponse.json(
        { error: `Role "${admin.role}" is not authorized to reorder categories.` },
        { status: 403 }
      );
    }

    const { orderedIds } = await req.json(); // Array of category IDs in order
    if (Array.isArray(orderedIds)) {
      for (let i = 0; i < orderedIds.length; i++) {
        await prisma.category.update({
          where: { id: orderedIds[i] },
          data: { displayOrder: i + 1 },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error reordering categories:", error);
    return NextResponse.json({ error: "Failed to reorder categories" }, { status: 500 });
  }
}
