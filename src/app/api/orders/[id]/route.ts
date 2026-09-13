import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { realtime } from "@/lib/realtime";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id: params.id }, { orderNumber: params.id }],
      },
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
            startTime: true,
          },
        },
        items: {
          include: {
            menuItem: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
                price: true,
                isVegetarian: true,
              },
            },
            selectedOptions: true,
          },
        },
        statusHistory: {
          orderBy: { timestamp: "asc" },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error: any) {
    console.error("Error fetching order:", error);
    return NextResponse.json({ error: "Failed to fetch order details." }, { status: 500 });
  }
}

const VALID_TRANSITIONS: Record<string, string[]> = {
  NEW: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["SERVED", "CANCELLED"],
  SERVED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized. Staff login required." }, { status: 401 });
    }

    const { status, note } = await req.json();

    if (!status) {
      return NextResponse.json({ error: "Target status is required." }, { status: 400 });
    }

    const currentOrder = await prisma.order.findFirst({
      where: {
        OR: [{ id: params.id }, { orderNumber: params.id }],
      },
      include: { table: true },
    });

    if (!currentOrder) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const fromStatus = currentOrder.status;
    const allowedNext = VALID_TRANSITIONS[fromStatus] || [];

    if (!allowedNext.includes(status)) {
      return NextResponse.json(
        {
          error: `Invalid transition: cannot change order status from "${fromStatus}" to "${status}". Allowed transitions: ${allowedNext.join(", ") || "None (Order is in terminal state)"}`,
        },
        { status: 400 }
      );
    }

    // Role-based transition authorization
    if (admin.role === "CHEF" && (status === "SERVED" || status === "COMPLETED")) {
      return NextResponse.json(
        { error: `Chefs cannot mark orders as ${status}. Only Waiters or Managers can mark orders as served/completed.` },
        { status: 403 }
      );
    }

    if (admin.role === "WAITER" && (status === "PREPARING" || status === "READY")) {
      return NextResponse.json(
        { error: `Waiters cannot mark orders as ${status}. Only Kitchen Chefs can manage cooking stages.` },
        { status: 403 }
      );
    }

    // Update order status and log history transactionally
    const updatedOrder = await prisma.$transaction(async (tx) => {
      return await tx.order.update({
        where: { id: currentOrder.id },
        data: {
          status,
          statusHistory: {
            create: {
              fromStatus,
              toStatus: status,
              note: note || `Status updated to ${status} by ${admin.name} (${admin.role})`,
            },
          },
        },
        include: {
          table: true,
          items: {
            include: {
              menuItem: true,
              selectedOptions: true,
            },
          },
          statusHistory: {
            orderBy: { timestamp: "asc" },
          },
        },
      });
    });

    const eventPayload = {
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      tableNumber: updatedOrder.table.tableNumber,
      tableName: updatedOrder.table.displayName,
      fromStatus,
      toStatus: status,
      timestamp: Date.now(),
    };

    // Broadcast standard ORDER_STATUS_UPDATED and legacy ORDER_STATUS_CHANGED
    realtime.broadcast("ORDER_STATUS_UPDATED", eventPayload);
    realtime.broadcast("ORDER_STATUS_CHANGED", eventPayload);

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error: any) {
    console.error("Error updating order status:", error);
    return NextResponse.json({ error: "Failed to update order status." }, { status: 500 });
  }
}
