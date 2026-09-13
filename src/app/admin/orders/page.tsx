"use client";

import React, { useEffect, useState } from "react";
import {
  Clock,
  ChefHat,
  CheckCircle2,
  XCircle,
  Play,
  Check,
  RotateCcw,
  AlertTriangle,
  RefreshCw,
  Search,
} from "lucide-react";
import { playOrderAlertChime } from "@/lib/sound";

export default function AdminLiveOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedTab, setSelectedTab] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const tabs = [
    { key: "ALL", label: "All" },
    { key: "NEW", label: "New" },
    { key: "ACCEPTED", label: "Accepted" },
    { key: "PREPARING", label: "Preparing" },
    { key: "READY", label: "Ready" },
    { key: "SERVED", label: "Served" },
    { key: "CANCELLED", label: "Cancelled" },
  ];

  const fetchOrders = async () => {
    try {
      const res = await fetch("/api/orders?status=ALL");
      const data = await res.json();
      if (data.orders) {
        setOrders(data.orders);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();

    const eventSource = new EventSource("/api/realtime");
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === "ORDER_CREATED" || parsed.type === "ORDER_STATUS_CHANGED") {
          fetchOrders();
        }
      } catch {}
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesTab = selectedTab === "ALL" || o.status === selectedTab;
    const matchesSearch =
      searchQuery === "" ||
      o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.table?.displayName?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const getElapsedTime = (createdAt: string) => {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins === 1) return "1 min ago";
    return `${mins} mins ago`;
  };

  return (
    <div className="space-y-6">
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-cream-border shadow-xs">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest-900">Live Order Management</h1>
          <p className="text-xs text-muted">
            Manage live table orders and transition statuses from reception to serving.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order or table..."
              className="pl-9 pr-4 py-2 text-xs bg-cream-50 border border-cream-border rounded-2xl focus:outline-none focus:border-forest-900"
            />
          </div>

          <button
            onClick={fetchOrders}
            className="p-2.5 rounded-2xl bg-cream-50 border border-cream-border text-forest-900 hover:bg-cream-100"
            title="Refresh orders"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => {
          const isSelected = selectedTab === tab.key;
          const count =
            tab.key === "ALL"
              ? orders.length
              : orders.filter((o) => o.status === tab.key).length;

          return (
            <button
              key={tab.key}
              onClick={() => setSelectedTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition-all shrink-0 ${
                isSelected
                  ? "bg-forest-900 text-cream-50 shadow-soft"
                  : "bg-white text-charcoal-900 border border-cream-border hover:bg-cream-50"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  isSelected ? "bg-mustard-500 text-forest-950" : "bg-cream-100 text-muted"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Orders Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-3xl bg-white border border-cream-border animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className={`p-5 rounded-3xl bg-white border transition-all flex flex-col justify-between shadow-xs ${
                order.status === "NEW"
                  ? "border-amber-400 ring-2 ring-amber-400/20"
                  : order.status === "PREPARING"
                  ? "border-terracotta-500/50"
                  : "border-cream-border"
              }`}
            >
              {/* Order Card Header */}
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-cream-border/70 pb-3">
                  <div>
                    <span className="font-serif font-bold text-lg text-forest-900">
                      #{order.orderNumber}
                    </span>
                    <span className="text-xs font-bold text-terracotta-500 block">
                      {order.table?.displayName || `Table ${order.table?.tableNumber}`}
                    </span>
                  </div>

                  <div className="text-right space-y-1">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        order.status === "NEW"
                          ? "bg-amber-100 text-amber-800"
                          : order.status === "ACCEPTED"
                          ? "bg-blue-100 text-blue-800"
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
                    <div className="flex items-center gap-1 text-[10px] text-muted justify-end">
                      <Clock className="w-3 h-3" />
                      <span>{getElapsedTime(order.createdAt)}</span>
                    </div>
                  </div>
                </div>

                {/* Items List */}
                <div className="py-2 space-y-2 text-xs">
                  {order.items.map((item: any) => (
                    <div key={item.id} className="space-y-0.5">
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-forest-900">
                          {item.quantity}× {item.menuItem?.name}
                        </span>
                        <span className="font-semibold text-charcoal-900">
                          ₹{item.totalItemPrice.toFixed(0)}
                        </span>
                      </div>
                      {item.selectedOptions?.length > 0 && (
                        <div className="text-[10px] text-muted pl-4">
                          {item.selectedOptions.map((o: any) => o.optionValueName).join(", ")}
                        </div>
                      )}
                      {item.notes && (
                        <div className="text-[10px] text-terracotta-600 pl-4 italic">
                          Note: {item.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Overall Instructions */}
                {order.specialInstructions && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-tight">
                    <strong className="block font-bold">Chef Note:</strong>
                    {order.specialInstructions}
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="pt-4 border-t border-cream-border/70 mt-3">
                <div className="flex items-center justify-between text-xs font-bold text-forest-900 mb-3">
                  <span>Total Amount</span>
                  <span className="text-base text-terracotta-500">
                    ₹{order.total.toFixed(2)}
                  </span>
                </div>

                {/* Status Action Buttons */}
                <div className="flex items-center gap-2">
                  {order.status === "NEW" && (
                    <>
                      <button
                        onClick={() => handleUpdateStatus(order.id, "ACCEPTED")}
                        className="flex-1 py-2 rounded-xl bg-forest-900 hover:bg-forest-800 text-cream-50 font-bold text-xs shadow-soft transition-colors"
                      >
                        Accept Order
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(order.id, "CANCELLED")}
                        className="px-3 py-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold transition-colors"
                        title="Cancel order"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {order.status === "ACCEPTED" && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, "PREPARING")}
                      className="w-full py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white font-bold text-xs shadow-soft transition-colors flex items-center justify-center gap-1.5"
                    >
                      <ChefHat className="w-4 h-4" />
                      <span>Start Preparing</span>
                    </button>
                  )}

                  {order.status === "PREPARING" && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, "READY")}
                      className="w-full py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs shadow-soft transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Mark Ready</span>
                    </button>
                  )}

                  {order.status === "READY" && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, "SERVED")}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-soft transition-colors flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mark Served</span>
                    </button>
                  )}

                  {order.status === "SERVED" && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, "COMPLETED")}
                      className="w-full py-2 rounded-xl bg-gray-800 hover:bg-gray-900 text-white font-bold text-xs transition-colors"
                    >
                      Complete Order
                    </button>
                  )}

                  {["COMPLETED", "CANCELLED"].includes(order.status) && (
                    <span className="w-full text-center text-xs text-muted font-medium py-1">
                      Archived ({order.status})
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-3xl border border-cream-border">
          <Clock className="w-10 h-10 text-muted/40 mx-auto mb-2" />
          <h4 className="font-bold text-sm text-charcoal-900">No orders in this category</h4>
          <p className="text-xs text-muted mt-1">
            New orders submitted by customers will appear here automatically.
          </p>
        </div>
      )}
    </div>
  );
}
