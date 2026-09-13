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

    if (!["OWNER", "MANAGER"].includes(admin.role)) {
      return NextResponse.json(
        { error: `Role "${admin.role}" is not authorized to view financial analytics.` },
        { status: 403 }
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const orders = await prisma.order.findMany({
      where: {
        createdAt: { gte: today },
      },
      include: {
        items: {
          include: {
            menuItem: {
              select: {
                id: true,
                name: true,
                category: { select: { name: true } },
              },
            },
          },
        },
        table: { select: { tableNumber: true } },
      },
    });

    const activeOrders = orders.filter((o) => !["COMPLETED", "CANCELLED"].includes(o.status));
    const preparingOrders = orders.filter((o) => o.status === "PREPARING");
    const readyOrders = orders.filter((o) => o.status === "READY");
    const servedOrders = orders.filter((o) => ["SERVED", "COMPLETED"].includes(o.status));
    const cancelledOrders = orders.filter((o) => o.status === "CANCELLED");

    const validCompletedOrders = orders.filter((o) => o.status !== "CANCELLED");
    const todayRevenue = validCompletedOrders.reduce((sum, o) => sum + o.total, 0);
    const averageOrderValue =
      validCompletedOrders.length > 0
        ? Math.round(todayRevenue / validCompletedOrders.length)
        : 0;

    // Item popularity calculation
    const itemMap = new Map<string, { name: string; category: string; count: number; revenue: number }>();
    const categoryMap = new Map<string, number>();

    orders.forEach((o) => {
      if (o.status === "CANCELLED") return;
      o.items.forEach((item) => {
        const name = item.menuItem.name;
        const cat = item.menuItem.category.name;
        const current = itemMap.get(name) || { name, category: cat, count: 0, revenue: 0 };
        current.count += item.quantity;
        current.revenue += item.totalItemPrice;
        itemMap.set(name, current);

        categoryMap.set(cat, (categoryMap.get(cat) || 0) + item.quantity);
      });
    });

    const topDishes = Array.from(itemMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const topCategories = Array.from(categoryMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Table occupancy stats
    const totalTables = await prisma.table.count();
    const activeTables = await prisma.table.count({ where: { status: "ACTIVE" } });
    const unavailableItems = await prisma.menuItem.count({ where: { isAvailable: false } });

    return NextResponse.json({
      todayRevenue,
      totalOrders: orders.length,
      activeOrdersCount: activeOrders.length,
      preparingCount: preparingOrders.length,
      readyCount: readyOrders.length,
      servedCount: servedOrders.length,
      cancelledCount: cancelledOrders.length,
      averageOrderValue,
      topDishes,
      topCategories,
      tableUtilization: totalTables > 0 ? Math.round((activeTables / totalTables) * 100) : 0,
      activeTables,
      totalTables,
      unavailableItems,
    });
  } catch (error: any) {
    console.error("Error generating analytics:", error);
    return NextResponse.json({ error: "Failed to generate analytics" }, { status: 500 });
  }
}
