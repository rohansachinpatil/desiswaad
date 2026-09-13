import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const restaurant = await prisma.restaurant.findFirst();
    return NextResponse.json({ restaurant });
  } catch (error: any) {
    console.error("Error fetching restaurant info:", error);
    return NextResponse.json({ error: "Failed to fetch restaurant" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, tagline, address, phone, taxRate, serviceChargeRate, enableAudioAlerts, currency } = body;

    const restaurant = await prisma.restaurant.findFirst();
    if (!restaurant) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }

    const updated = await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(tagline !== undefined ? { tagline } : {}),
        ...(address !== undefined ? { address } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(taxRate !== undefined ? { taxRate: Number(taxRate) } : {}),
        ...(serviceChargeRate !== undefined ? { serviceChargeRate: Number(serviceChargeRate) } : {}),
        ...(enableAudioAlerts !== undefined ? { enableAudioAlerts: !!enableAudioAlerts } : {}),
        ...(currency !== undefined ? { currency } : {}),
      },
    });

    return NextResponse.json({ success: true, restaurant: updated });
  } catch (error: any) {
    console.error("Error updating restaurant:", error);
    return NextResponse.json({ error: "Failed to update restaurant settings" }, { status: 500 });
  }
}
