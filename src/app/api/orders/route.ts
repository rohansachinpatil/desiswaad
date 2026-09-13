import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { realtime } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status"); // "ALL", "NEW", "ACCEPTED", "PREPARING", "READY", "SERVED", "CANCELLED"
    const tableId = searchParams.get("tableId");
    const sessionId = searchParams.get("sessionId");

    const where: any = {};
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (tableId) {
      where.tableId = tableId;
    }
    if (sessionId) {
      where.tableSessionId = sessionId;
    }

    const orders = await prisma.order.findMany({
      where,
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

    return NextResponse.json({ orders });
  } catch (error: any) {
    console.error("Error fetching orders:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      tableId,
      tableSessionId,
      items,
      specialInstructions,
      customerName,
    } = body;

    if (!tableId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Valid table and at least one item are required." },
        { status: 400 }
      );
    }

    // Execute transactional order creation
    const { newOrder, session, table } = await prisma.$transaction(async (tx) => {
      const dbTable = await tx.table.findUnique({
        where: { id: tableId },
        include: { restaurant: true },
      });

      if (!dbTable) {
        throw new Error("TABLE_NOT_FOUND");
      }

      // Resolve or find active session
      let activeSession = null;
      if (tableSessionId) {
        activeSession = await tx.tableSession.findUnique({
          where: { id: tableSessionId },
        });
      }

      if (!activeSession || activeSession.status !== "ACTIVE") {
        activeSession = await tx.tableSession.findFirst({
          where: { tableId: dbTable.id, status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
        });

        if (!activeSession) {
          const randCode = Math.floor(1000 + Math.random() * 9000);
          activeSession = await tx.tableSession.create({
            data: {
              tableId: dbTable.id,
              sessionCode: `SESS-${dbTable.tableNumber}-${randCode}`,
              status: "ACTIVE",
              totalAmount: 0,
            },
          });
        }
      }

      // Ensure table status is ACTIVE
      if (dbTable.status !== "ACTIVE") {
        await tx.table.update({
          where: { id: dbTable.id },
          data: { status: "ACTIVE" },
        });
      }

      // Calculate subtotal from database items to guarantee price integrity
      let calculatedSubtotal = 0;
      const orderItemsToCreate: any[] = [];

      for (const cartItem of items) {
        const dbItem = await tx.menuItem.findUnique({
          where: { id: cartItem.menuItemId },
          include: {
            options: {
              include: { values: true },
            },
          },
        });

        if (!dbItem) continue;

        // Server-side availability validation
        if (!dbItem.isAvailable) {
          const err: any = new Error(`Sorry, "${dbItem.name}" is currently sold out and unavailable.`);
          err.code = "ITEM_UNAVAILABLE";
          throw err;
        }

        let itemUnitPrice = dbItem.price; // Always read from database
        const selectedOptionsData: any[] = [];

        if (cartItem.options && Array.isArray(cartItem.options)) {
          for (const opt of cartItem.options) {
            let optionPrice = 0;
            for (const optGroup of dbItem.options) {
              if (optGroup.name === opt.optionName) {
                const matchedVal = optGroup.values.find((v) => v.name === opt.valueName);
                if (matchedVal) {
                  optionPrice = matchedVal.price;
                  break;
                }
              }
            }

            itemUnitPrice += optionPrice;
            selectedOptionsData.push({
              optionName: opt.optionName,
              optionValueName: opt.valueName,
              additionalPrice: optionPrice,
            });
          }
        }

        const quantity = Math.max(1, Number(cartItem.quantity) || 1);
        const totalItemPrice = Number((itemUnitPrice * quantity).toFixed(2));
        calculatedSubtotal += totalItemPrice;

        orderItemsToCreate.push({
          menuItemId: dbItem.id,
          quantity,
          unitPrice: itemUnitPrice,
          totalItemPrice,
          notes: cartItem.notes ? String(cartItem.notes).slice(0, 200) : null,
          selectedOptions: {
            create: selectedOptionsData,
          },
        });
      }

      if (orderItemsToCreate.length === 0) {
        throw new Error("NO_VALID_ITEMS");
      }

      calculatedSubtotal = Number(calculatedSubtotal.toFixed(2));

      // Calculate tax and service charge from Restaurant in PostgreSQL
      const taxRate = dbTable.restaurant.taxRate ?? 5.0;
      const serviceChargeRate = dbTable.restaurant.serviceChargeRate ?? 0.0;

      const taxAmount = Number(((calculatedSubtotal * taxRate) / 100).toFixed(2));
      const serviceChargeAmount = Number(((calculatedSubtotal * serviceChargeRate) / 100).toFixed(2));
      const totalAmount = Number((calculatedSubtotal + taxAmount + serviceChargeAmount).toFixed(2));

      // Generate readable Order Number: DS1024, DS1025...
      const orderCount = await tx.order.count();
      const orderNumber = `DS${1024 + orderCount}`;

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          restaurantId: dbTable.restaurantId,
          tableId: dbTable.id,
          tableSessionId: activeSession.id,
          status: "NEW",
          subtotal: calculatedSubtotal,
          tax: taxAmount,
          serviceCharge: serviceChargeAmount,
          total: totalAmount,
          specialInstructions: specialInstructions ? String(specialInstructions).slice(0, 200) : null,
          customerName: customerName ? String(customerName).slice(0, 60) : `Guest (${dbTable.displayName})`,
          items: {
            create: orderItemsToCreate,
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: "NEW",
              note: "Order placed by customer from table QR",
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
        },
      });

      // Update session running total
      await tx.tableSession.update({
        where: { id: activeSession.id },
        data: {
          totalAmount: {
            increment: totalAmount,
          },
        },
      });

      // Create Notification for Staff
      await tx.notification.create({
        data: {
          restaurantId: dbTable.restaurantId,
          type: "ORDER_NEW",
          tableId: dbTable.id,
          tableNumber: dbTable.tableNumber,
          message: `New Order ${orderNumber} from ${dbTable.displayName} (₹${totalAmount})`,
          status: "PENDING",
          orderId: createdOrder.id,
        },
      });

      return { newOrder: createdOrder, session: activeSession, table: dbTable };
    });

    // Broadcast Realtime Event
    realtime.broadcast("ORDER_CREATED", {
      orderId: newOrder.id,
      orderNumber: newOrder.orderNumber,
      tableNumber: table.tableNumber,
      tableName: table.displayName,
      total: newOrder.total,
      itemCount: newOrder.items.length,
      createdAt: newOrder.createdAt,
    });

    return NextResponse.json({
      success: true,
      order: {
        id: newOrder.id,
        orderNumber: newOrder.orderNumber,
        status: newOrder.status,
        subtotal: newOrder.subtotal,
        tax: newOrder.tax,
        total: newOrder.total,
        createdAt: newOrder.createdAt,
        table: {
          number: table.tableNumber,
          name: table.displayName,
        },
        sessionCode: session.sessionCode,
      },
    });
  } catch (error: any) {
    console.error("Order creation error:", error);
    if (error.code === "ITEM_UNAVAILABLE" || (error.message && error.message.startsWith("Sorry,"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error.message === "TABLE_NOT_FOUND") {
      return NextResponse.json({ error: "Invalid table specified. Please rescan table QR." }, { status: 404 });
    }
    if (error.message === "NO_VALID_ITEMS") {
      return NextResponse.json({ error: "No valid menu items found in order." }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to place order. Please try again." }, { status: 500 });
  }
}
