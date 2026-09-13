import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized. Staff login required." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const tableId = searchParams.get("tableId");
    const sessionId = searchParams.get("sessionId");

    const bills = await prisma.bill.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(tableId ? { tableId } : {}),
        ...(sessionId ? { tableSessionId: sessionId } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        table: {
          select: {
            id: true,
            tableNumber: true,
            displayName: true,
          },
        },
        tableSession: {
          select: {
            id: true,
            sessionCode: true,
            status: true,
            startTime: true,
            endTime: true,
          },
        },
      },
    });

    return NextResponse.json({ bills });
  } catch (error: any) {
    console.error("Error fetching bills:", error);
    return NextResponse.json({ error: "Failed to fetch bills." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { tableId, sessionId } = body;

    if (!tableId && !sessionId) {
      return NextResponse.json(
        { error: "Table ID or Session ID is required to generate bill." },
        { status: 400 }
      );
    }

    // Find active table session
    const session = await prisma.tableSession.findFirst({
      where: {
        ...(sessionId ? { id: sessionId } : { tableId, status: "ACTIVE" }),
      },
      include: {
        table: { include: { restaurant: true } },
        orders: {
          where: { status: { notIn: ["CANCELLED"] } },
          include: {
            items: {
              include: {
                menuItem: true,
                selectedOptions: true,
              },
            },
          },
        },
      },
    });

    if (!session) {
      return NextResponse.json(
        { error: "No active dining session found for this table." },
        { status: 404 }
      );
    }

    // Calculate subtotal, tax, and total from orders
    const subtotal = Number(
      session.orders.reduce((sum, o) => sum + o.subtotal, 0).toFixed(2)
    );
    const tax = Number(
      session.orders.reduce((sum, o) => sum + o.tax, 0).toFixed(2)
    );
    const total = Number(
      session.orders.reduce((sum, o) => sum + o.total, 0).toFixed(2)
    );

    // Check if bill already exists for this session
    let bill = await prisma.bill.findFirst({
      where: { tableSessionId: session.id },
    });

    if (bill) {
      bill = await prisma.bill.update({
        where: { id: bill.id },
        data: { subtotal, tax, total },
      });
    } else {
      const randNum = Math.floor(1000 + Math.random() * 9000);
      bill = await prisma.bill.create({
        data: {
          tableSessionId: session.id,
          tableId: session.tableId,
          billNumber: `BILL-${session.table.tableNumber}-${randNum}`,
          subtotal,
          tax,
          total,
          status: "REQUESTED",
        },
      });
    }

    return NextResponse.json({
      success: true,
      bill,
      orders: session.orders,
      table: {
        number: session.table.tableNumber,
        name: session.table.displayName,
      },
    });
  } catch (error: any) {
    console.error("Error generating bill:", error);
    return NextResponse.json({ error: "Failed to generate bill." }, { status: 500 });
  }
}
