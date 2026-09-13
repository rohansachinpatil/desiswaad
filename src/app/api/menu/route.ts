import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { realtime } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const categorySlug = searchParams.get("category");
    const query = searchParams.get("q");

    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      include: {
        menuItems: {
          where: {
            ...(categorySlug ? { category: { slug: categorySlug } } : {}),
            ...(query
              ? {
                  OR: [
                    { name: { contains: query } },
                    { description: { contains: query } },
                  ],
                }
              : {}),
          },
          orderBy: [{ isBestseller: "desc" }, { displayOrder: "asc" }],
          include: {
            options: {
              include: {
                values: {
                  orderBy: { displayOrder: "asc" },
                },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ categories });
  } catch (error: any) {
    console.error("Error fetching menu:", error);
    return NextResponse.json({ error: "Failed to fetch menu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized. Staff login required." }, { status: 401 });
    }

    if (!["OWNER", "MANAGER", "CHEF"].includes(admin.role)) {
      return NextResponse.json(
        { error: `Role "${admin.role}" is not authorized to create menu items.` },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      name,
      description,
      price,
      categoryId,
      imageUrl,
      isVegetarian,
      isBestseller,
      isSpicy,
      spiceLevel,
      preparationTime,
      options,
    } = body;

    if (!name || !price || !categoryId) {
      return NextResponse.json(
        { error: "Name, price, and category are required." },
        { status: 400 }
      );
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") + `-${Math.floor(100 + Math.random() * 900)}`;

    const newItem = await prisma.menuItem.create({
      data: {
        restaurantId: admin.restaurantId,
        categoryId,
        name: name.trim(),
        slug,
        description: description || "",
        price: Number(price),
        imageUrl: imageUrl || "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
        isVegetarian: isVegetarian !== undefined ? isVegetarian : true,
        isBestseller: !!isBestseller,
        isSpicy: !!isSpicy,
        spiceLevel: Number(spiceLevel) || 1,
        preparationTime: Number(preparationTime) || 15,
        options: options?.length
          ? {
              create: options.map((opt: any) => ({
                name: opt.name,
                minSelect: opt.minSelect ?? 0,
                maxSelect: opt.maxSelect ?? 1,
                isRequired: !!opt.isRequired,
                values: {
                  create: opt.values.map((v: any, idx: number) => ({
                    name: v.name,
                    price: Number(v.price) || 0,
                    isDefault: !!v.isDefault,
                    displayOrder: idx + 1,
                  })),
                },
              })),
            }
          : undefined,
      },
      include: {
        category: true,
        options: { include: { values: true } },
      },
    });

    realtime.broadcast("MENU_UPDATED", { action: "CREATED", item: newItem });

    return NextResponse.json({ success: true, item: newItem });
  } catch (error: any) {
    console.error("Error creating menu item:", error);
    return NextResponse.json({ error: "Failed to create menu item." }, { status: 500 });
  }
}
