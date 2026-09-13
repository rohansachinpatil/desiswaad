import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { realtime } from "@/lib/realtime";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const notifications = await prisma.notification.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        table: {
          select: {
            id: true,
            tableNumber: true,
            displayName: true,
          },
        },
      },
    });

    return NextResponse.json({ notifications });
  } catch (error: any) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { type, tableNumber, tableId, message } = body;

    if (!type || (!tableNumber && !tableId)) {
      return NextResponse.json(
        { error: "Notification type and table are required." },
        { status: 400 }
      );
    }

    let resolvedTable = null;
    if (tableId) {
      resolvedTable = await prisma.table.findUnique({ where: { id: tableId } });
    } else if (tableNumber) {
      resolvedTable = await prisma.table.findUnique({ where: { tableNumber } });
    }

    const tNum = resolvedTable?.tableNumber || tableNumber || "T12";
    const tName = resolvedTable?.displayName || `Table ${tNum.replace("T", "")}`;

    let generatedMessage = message;
    if (!generatedMessage) {
      if (type === "WAITER_CALLED") {
        generatedMessage = `${tName} requested waiter assistance.`;
      } else if (type === "BILL_REQUESTED") {
        generatedMessage = `${tName} requested the bill.`;
      }
    }

    const notif = await prisma.notification.create({
      data: {
        restaurantId: resolvedTable?.restaurantId,
        type,
        tableId: resolvedTable?.id,
        tableNumber: tNum,
        message: generatedMessage,
        status: "PENDING",
      },
    });

    // If BILL_REQUESTED, also create or check bill record
    if (type === "BILL_REQUESTED" && resolvedTable) {
      const activeSession = await prisma.tableSession.findFirst({
        where: { tableId: resolvedTable.id, status: "ACTIVE" },
        include: {
          orders: {
            where: { status: { notIn: ["CANCELLED"] } },
          },
        },
      });

      if (activeSession) {
        const subtotal = activeSession.orders.reduce((acc, o) => acc + o.subtotal, 0);
        const tax = activeSession.orders.reduce((acc, o) => acc + o.tax, 0);
        const total = activeSession.orders.reduce((acc, o) => acc + o.total, 0);

        const existingBill = await prisma.bill.findFirst({
          where: { tableSessionId: activeSession.id },
        });

        if (!existingBill) {
          const randBillNum = Math.floor(1000 + Math.random() * 9000);
          await prisma.bill.create({
            data: {
              tableSessionId: activeSession.id,
              tableId: resolvedTable.id,
              billNumber: `BILL-${randBillNum}`,
              subtotal,
              tax,
              total,
              status: "REQUESTED",
            },
          });
        }
      }
    }

    // Broadcast Realtime Event to Admin
    realtime.broadcast(type as any, {
      id: notif.id,
      type,
      tableNumber: tNum,
      tableName: tName,
      message: generatedMessage,
      createdAt: notif.createdAt,
    });

    return NextResponse.json({ success: true, notification: notif });
  } catch (error: any) {
    console.error("Error creating notification:", error);
    return NextResponse.json({ error: "Failed to dispatch notification" }, { status: 500 });
  }
}
