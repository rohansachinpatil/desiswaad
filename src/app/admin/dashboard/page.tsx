"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BellRing,
  ChefHat,
  CheckCircle,
  IndianRupee,
  Clock,
  ArrowRight,
  RefreshCw,
  Utensils,
  TrendingUp,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>({
    activeOrdersCount: 0,
    preparingCount: 0,
    readyCount: 0,
    servedCount: 0,
    todayRevenue: 0,
    averageOrderValue: 0,
    totalOrders: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, ordersRes] = await Promise.all([
        fetch("/api/analytics"),
        fetch("/api/orders?status=ALL"),
      ]);

      const analyticsData = await analyticsRes.json();
      const ordersData = await ordersRes.json();

      if (analyticsData) setStats(analyticsData);
      if (ordersData.orders) setRecentOrders(ordersData.orders.slice(0, 6));
    } catch (e) {
      console.error("Dashboard fetch error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Listen to realtime updates
    const eventSource = new EventSource("/api/realtime");
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (["ORDER_CREATED", "ORDER_STATUS_CHANGED", "TABLE_UPDATED"].includes(parsed.type)) {
          fetchDashboardData();
        }
      } catch {}
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const todayStr = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-cream-border shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl font-bold text-forest-900">
              Desi Swaad Operations
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              Active Service
            </span>
          </div>
          <p className="text-xs text-muted mt-1">
            {todayStr} • Kulkarni Baug, Nashik, Maharashtra
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-cream-50 hover:bg-cream-100 border border-cream-border text-xs font-bold text-forest-900 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          <Link
            href="/admin/orders"
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shadow-soft transition-colors"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>View Live Orders</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* Active Orders */}
        <div className="p-5 rounded-3xl bg-white border border-cream-border shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">Active</span>
            <div className="w-8 h-8 rounded-xl bg-forest-900/10 text-forest-900 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-serif font-bold text-forest-900">
              {stats.activeOrdersCount}
            </span>
            <span className="text-[11px] text-muted block mt-0.5">Orders in flight</span>
          </div>
        </div>

        {/* Preparing */}
        <div className="p-5 rounded-3xl bg-white border border-cream-border shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">Preparing</span>
            <div className="w-8 h-8 rounded-xl bg-terracotta-500/10 text-terracotta-500 flex items-center justify-center">
              <ChefHat className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-serif font-bold text-terracotta-500">
              {stats.preparingCount}
            </span>
            <span className="text-[11px] text-muted block mt-0.5">Cooking now</span>
          </div>
        </div>

        {/* Ready */}
        <div className="p-5 rounded-3xl bg-white border border-cream-border shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">Ready</span>
            <div className="w-8 h-8 rounded-xl bg-mustard-500/15 text-mustard-600 flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-serif font-bold text-mustard-600">
              {stats.readyCount}
            </span>
            <span className="text-[11px] text-muted block mt-0.5">Waiting for server</span>
          </div>
        </div>

        {/* Served */}
        <div className="p-5 rounded-3xl bg-white border border-cream-border shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">Served</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-serif font-bold text-emerald-700">
              {stats.servedCount}
            </span>
            <span className="text-[11px] text-muted block mt-0.5">Delivered to table</span>
          </div>
        </div>

        {/* Today's Revenue */}
        <div className="col-span-2 md:col-span-1 p-5 rounded-3xl bg-forest-900 text-cream-50 shadow-soft flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cream-200/80 uppercase tracking-wider">Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-white/10 text-mustard-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-serif font-bold text-mustard-400">
              ₹{Number(stats.todayRevenue).toFixed(0)}
            </span>
            <span className="text-[11px] text-cream-200/70 block mt-0.5">
              Avg ₹{stats.averageOrderValue}
            </span>
          </div>
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="bg-white rounded-3xl border border-cream-border p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-terracotta-500" />
            <h3 className="font-serif text-lg font-bold text-forest-900">
              Recent Live Activity
            </h3>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-terracotta-500 hover:underline flex items-center gap-1"
          >
            <span>Open Kanban View</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-2xl bg-cream-50 animate-pulse" />
            ))}
          </div>
        ) : recentOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-cream-border text-muted uppercase text-[10px] tracking-wider">
                  <th className="pb-3 font-semibold">Order</th>
                  <th className="pb-3 font-semibold">Table</th>
                  <th className="pb-3 font-semibold">Items</th>
                  <th className="pb-3 font-semibold">Total</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Time</th>
                  <th className="pb-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-border/60">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-cream-50/50 transition-colors">
                    <td className="py-3 font-bold text-forest-900">
                      #{order.orderNumber}
                    </td>
                    <td className="py-3 font-semibold">
                      {order.table?.displayName || `Table ${order.table?.tableNumber}`}
                    </td>
                    <td className="py-3 text-muted max-w-xs truncate">
                      {order.items?.map((it: any) => `${it.quantity}× ${it.menuItem?.name}`).join(", ")}
                    </td>
                    <td className="py-3 font-extrabold text-forest-900">
                      ₹{order.total.toFixed(2)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          order.status === "NEW"
                            ? "bg-amber-100 text-amber-800"
                            : order.status === "PREPARING"
                            ? "bg-orange-100 text-orange-800"
                            : order.status === "READY"
                            ? "bg-purple-100 text-purple-800"
                            : order.status === "SERVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 text-muted">
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/admin/orders?highlight=${order.id}`}
                        className="px-3 py-1.5 rounded-xl bg-cream-50 hover:bg-forest-900 hover:text-cream-50 text-forest-900 font-bold border border-cream-border transition-colors text-[11px]"
                      >
                        Manage →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-center text-muted text-xs py-8">No recent orders yet.</p>
        )}
      </div>
    </div>
  );
}
