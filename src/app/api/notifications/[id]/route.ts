import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { realtime } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { status } = await req.json();
    if (!["PENDING", "ACKNOWLEDGED", "RESOLVED"].includes(status)) {
      return NextResponse.json({ error: "Invalid notification status." }, { status: 400 });
    }

    const updated = await prisma.notification.update({
      where: { id: params.id },
      data: { status },
    });

    realtime.broadcast("NOTIFICATION_UPDATED" as any, {
      id: updated.id,
      status: updated.status,
      tableNumber: updated.tableNumber,
      type: updated.type,
      updatedAt: updated.updatedAt,
    });

    return NextResponse.json({ success: true, notification: updated });
  } catch (error: any) {
    console.error("Error updating notification:", error);
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 });
  }
}
