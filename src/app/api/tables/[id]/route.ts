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
    const table = await prisma.table.findUnique({
      where: { id: params.id },
      include: {
        sessions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            orders: {
              include: {
                items: {
                  include: {
                    menuItem: { select: { name: true, imageUrl: true } },
                    selectedOptions: true,
                  },
                },
              },
              orderBy: { createdAt: "desc" },
            },
            bills: {
              orderBy: { createdAt: "desc" },
              take: 1,
            },
          },
        },
      },
    });

    if (!table) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }

    return NextResponse.json({ table });
  } catch (error: any) {
    console.error("Error fetching table detail:", error);
    return NextResponse.json({ error: "Failed to fetch table details." }, { status: 500 });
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

    if (!["OWNER", "MANAGER", "WAITER"].includes(admin.role)) {
      return NextResponse.json(
        { error: `Role "${admin.role}" is not authorized to modify table statuses or close sessions.` },
        { status: 403 }
      );
    }

    const { action, status } = await req.json();

    if (action === "CLOSE_TABLE") {
      // Complete active session and reset table to AVAILABLE transactionally
      const updatedTable = await prisma.$transaction(async (tx) => {
        const activeSession = await tx.tableSession.findFirst({
          where: { tableId: params.id, status: "ACTIVE" },
        });

        if (activeSession) {
          await tx.tableSession.update({
            where: { id: activeSession.id },
            data: {
              status: "COMPLETED",
              endTime: new Date(),
            },
          });

          // Also close any associated open bills
          await tx.bill.updateMany({
            where: {
              tableSessionId: activeSession.id,
              status: "REQUESTED",
            },
            data: {
              status: "CLOSED",
            },
          });
        }

        return await tx.table.update({
          where: { id: params.id },
          data: { status: "AVAILABLE" },
        });
      });

      realtime.broadcast("TABLE_UPDATED", {
        tableId: updatedTable.id,
        tableNumber: updatedTable.tableNumber,
        status: "AVAILABLE",
        sessionClosed: true,
      });

      return NextResponse.json({ success: true, table: updatedTable });
    }

    if (status) {
      const updatedTable = await prisma.table.update({
        where: { id: params.id },
        data: { status },
      });

      realtime.broadcast("TABLE_UPDATED", {
        tableId: updatedTable.id,
        tableNumber: updatedTable.tableNumber,
        status,
      });

      return NextResponse.json({ success: true, table: updatedTable });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Error updating table:", error);
    return NextResponse.json({ error: "Failed to update table." }, { status: 500 });
  }
}
