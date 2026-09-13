import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { realtime } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const item = await prisma.menuItem.findFirst({
      where: {
        OR: [{ id: params.id }, { slug: params.id }],
      },
      include: {
        category: true,
        options: {
          include: {
            values: {
              orderBy: { displayOrder: "asc" },
            },
          },
        },
      },
    });

    if (!item) {
      return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    }

    return NextResponse.json({ item });
  } catch (error: any) {
    console.error("Error fetching menu item:", error);
    return NextResponse.json({ error: "Failed to fetch item." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized. Staff login required." }, { status: 401 });
    }

    const body = await req.json();
    const { isAvailable, price, name, description, categoryId, imageUrl, isBestseller, isSpicy, spiceLevel } = body;

    // RBAC: If updating price or core catalog metadata, require OWNER or MANAGER
    const isPriceOrCatalogEdit = price !== undefined || name !== undefined || categoryId !== undefined || description !== undefined;
    if (isPriceOrCatalogEdit && !["OWNER", "MANAGER"].includes(admin.role)) {
      return NextResponse.json(
        { error: `Role "${admin.role}" is not authorized to edit menu pricing or catalog metadata. Only Owners and Managers may alter prices.` },
        { status: 403 }
      );
    }

    // Chefs are allowed to toggle availability
    if (!["OWNER", "MANAGER", "CHEF"].includes(admin.role)) {
      return NextResponse.json(
        { error: `Role "${admin.role}" is not authorized to modify menu item status.` },
        { status: 403 }
      );
    }

    const updatedItem = await prisma.menuItem.update({
      where: { id: params.id },
      data: {
        ...(isAvailable !== undefined ? { isAvailable } : {}),
        ...(price !== undefined ? { price: Number(price) } : {}),
        ...(name !== undefined ? { name: name.trim() } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(categoryId !== undefined ? { categoryId } : {}),
        ...(imageUrl !== undefined ? { imageUrl } : {}),
        ...(isBestseller !== undefined ? { isBestseller } : {}),
        ...(isSpicy !== undefined ? { isSpicy } : {}),
        ...(spiceLevel !== undefined ? { spiceLevel: Number(spiceLevel) } : {}),
      },
      include: { category: true },
    });

    realtime.broadcast("MENU_UPDATED", { action: "UPDATED", item: updatedItem });

    return NextResponse.json({ success: true, item: updatedItem });
  } catch (error: any) {
    console.error("Error updating menu item:", error);
    return NextResponse.json({ error: "Failed to update menu item." }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized. Staff login required." }, { status: 401 });
    }

    if (!["OWNER", "MANAGER"].includes(admin.role)) {
      return NextResponse.json(
        { error: `Role "${admin.role}" is not authorized to delete menu items. Only Owners and Managers can delete items.` },
        { status: 403 }
      );
    }

    await prisma.menuItem.delete({
      where: { id: params.id },
    });

    realtime.broadcast("MENU_UPDATED", { action: "DELETED", id: params.id });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting menu item:", error);
    return NextResponse.json({ error: "Failed to delete item." }, { status: 500 });
  }
}
