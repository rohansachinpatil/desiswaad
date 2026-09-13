import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const tables = await prisma.table.findMany({
      orderBy: { tableNumber: "asc" },
      include: {
        sessions: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            orders: {
              where: {
                status: { notIn: ["CANCELLED"] },
              },
              select: {
                id: true,
                orderNumber: true,
                status: true,
                total: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });

    const enrichedTables = tables.map((table) => {
      const activeSession = table.sessions[0] || null;
      const orders = activeSession ? activeSession.orders : [];
      const sessionTotal = orders.reduce((sum, o) => sum + o.total, 0);

      return {
        id: table.id,
        tableNumber: table.tableNumber,
        displayName: table.displayName,
        capacity: table.capacity,
        qrToken: table.qrToken,
        status: activeSession ? "ACTIVE" : table.status,
        activeSession: activeSession
          ? {
              id: activeSession.id,
              sessionCode: activeSession.sessionCode,
              startTime: activeSession.startTime,
              ordersCount: orders.length,
              totalAmount: sessionTotal,
            }
          : null,
      };
    });

    return NextResponse.json({ tables: enrichedTables });
  } catch (error: any) {
    console.error("Error fetching tables:", error);
    return NextResponse.json({ error: "Failed to fetch tables." }, { status: 500 });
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
        { error: `Role "${admin.role}" is not authorized to create tables.` },
        { status: 403 }
      );
    }

    const { tableNumber, displayName, capacity } = await req.json();

    if (!tableNumber || !displayName) {
      return NextResponse.json(
        { error: "Table number and display name are required." },
        { status: 400 }
      );
    }

    const formattedNumber = tableNumber.toUpperCase().trim();
    const qrToken = `ds-qr-${formattedNumber.toLowerCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newTable = await prisma.table.create({
      data: {
        restaurantId: admin.restaurantId,
        tableNumber: formattedNumber,
        displayName: displayName.trim(),
        capacity: Number(capacity) || 4,
        qrToken,
        status: "AVAILABLE",
      },
    });

    return NextResponse.json({ success: true, table: newTable });
  } catch (error: any) {
    console.error("Error creating table:", error);
    return NextResponse.json(
      { error: "Failed to create table. Ensure table number is unique." },
      { status: 500 }
    );
  }
}
