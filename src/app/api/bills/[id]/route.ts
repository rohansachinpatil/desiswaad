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
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized. Staff login required." }, { status: 401 });
    }

    const bill = await prisma.bill.findFirst({
      where: {
        OR: [{ id: params.id }, { billNumber: params.id }],
      },
      include: {
        table: true,
        tableSession: {
          include: {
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
        },
      },
    });

    if (!bill) {
      return NextResponse.json({ error: "Bill not found." }, { status: 404 });
    }

    return NextResponse.json({ bill });
  } catch (error: any) {
    console.error("Error fetching bill:", error);
    return NextResponse.json({ error: "Failed to fetch bill." }, { status: 500 });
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

    const { status, paymentMethod, closeTable } = await req.json();

    const currentBill = await prisma.bill.findFirst({
      where: {
        OR: [{ id: params.id }, { billNumber: params.id }],
      },
      include: { table: true },
    });

    if (!currentBill) {
      return NextResponse.json({ error: "Bill not found." }, { status: 404 });
    }

    const allowedStatuses = ["REQUESTED", "PAID", "CLOSED"];
    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid bill status." }, { status: 400 });
    }

    // Execute updates transactionally
    const { updatedBill, table } = await prisma.$transaction(async (tx) => {
      const bill = await tx.bill.update({
        where: { id: currentBill.id },
        data: {
          ...(status ? { status } : {}),
          ...(paymentMethod ? { paymentMethod } : {}),
          ...(status === "PAID" ? { paidAt: new Date() } : {}),
        },
      });

      let updatedTable = currentBill.table;

      // If closeTable is true or status is marked PAID/CLOSED with closeTable requested
      if (closeTable) {
        // Complete the session
        await tx.tableSession.update({
          where: { id: currentBill.tableSessionId },
          data: {
            status: "COMPLETED",
            endTime: new Date(),
          },
        });

        // Set table back to AVAILABLE
        updatedTable = await tx.table.update({
          where: { id: currentBill.tableId },
          data: { status: "AVAILABLE" },
        });
      }

      return { updatedBill: bill, table: updatedTable };
    });

    if (closeTable) {
      realtime.broadcast("TABLE_UPDATED", {
        tableId: table.id,
        tableNumber: table.tableNumber,
        status: "AVAILABLE",
        sessionClosed: true,
      });
    }

    return NextResponse.json({
      success: true,
      bill: updatedBill,
      tableClosed: !!closeTable,
    });
  } catch (error: any) {
    console.error("Error updating bill:", error);
    return NextResponse.json({ error: "Failed to update bill." }, { status: 500 });
  }
}
