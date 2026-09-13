"use client";

import React, { useEffect, useState } from "react";
import { ChefHat, Clock, AlertTriangle, Check, Play, RefreshCw } from "lucide-react";

export default function KitchenKDSPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

    return () => eventSource.close();
  }, []);

  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      fetchOrders();
    } catch (e) {
      console.error(e);
    }
  };

  const newOrders = orders.filter((o) => ["NEW", "ACCEPTED"].includes(o.status));
  const preparingOrders = orders.filter((o) => o.status === "PREPARING");
  const readyOrders = orders.filter((o) => o.status === "READY");

  const getElapsedMins = (createdAt: string) => {
    const diff = Date.now() - new Date(createdAt).getTime();
    return Math.floor(diff / 60000);
  };

  return (
    <div className="space-y-4">
      {/* KDS Header */}
      <div className="flex items-center justify-between bg-forest-950 text-cream-50 p-4 rounded-3xl border border-forest-800 shadow-soft">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-mustard-500 text-forest-950 flex items-center justify-center font-bold">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-serif text-xl font-bold text-cream-50">
              Kitchen Display System (KDS)
            </h1>
            <p className="text-xs text-cream-200/80">
              Live Cooking Queue • High-contrast Tablet Mode
            </p>
          </div>
        </div>

        <button
          onClick={fetchOrders}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-forest-900 text-xs font-bold text-cream-100 hover:bg-forest-800 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* 3 Large Kitchen Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        {/* Column 1: NEW / QUEUED */}
        <div className="space-y-3">
          <div className="p-3 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-between text-amber-900 font-bold text-sm">
            <span>QUEUED ({newOrders.length})</span>
            <span className="text-xs font-mono">NEW INCOMING</span>
          </div>

          <div className="space-y-3">
            {newOrders.map((o) => {
              const mins = getElapsedMins(o.createdAt);
              return (
                <div
                  key={o.id}
                  className="p-4 rounded-3xl bg-white border-2 border-amber-300 shadow-soft space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-cream-border/70 pb-2">
                    <div>
                      <span className="font-mono text-xl font-bold text-forest-900">
                        #{o.orderNumber}
                      </span>
                      <span className="font-extrabold text-sm text-terracotta-500 block">
                        {o.table?.displayName}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-xl font-mono text-xs font-bold ${
                        mins > 10 ? "bg-red-100 text-red-700 animate-pulse" : "bg-cream-100 text-charcoal-900"
                      }`}
                    >
                      {mins}m ago
                    </span>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    {o.items.map((it: any) => (
                      <div key={it.id} className="font-bold text-forest-900">
                        <span className="text-terracotta-500 font-extrabold text-base mr-1.5">
                          {it.quantity}×
                        </span>
                        <span>{it.menuItem?.name}</span>
                        {it.notes && (
                          <span className="block text-xs font-semibold text-amber-800 pl-6">
                            Note: {it.notes}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {o.specialInstructions && (
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-900 text-xs font-bold">
                      Order Note: {o.specialInstructions}
                    </div>
                  )}

                  <button
                    onClick={() => handleUpdateStatus(o.id, "PREPARING")}
                    className="w-full py-3 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 text-white font-extrabold text-sm shadow-soft flex items-center justify-center gap-2 active:scale-95 transition-transform"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>START PREPARING</span>
                  </button>
                </div>
              );
            })}
            {newOrders.length === 0 && (
              <p className="text-center text-xs text-muted py-8">Queue clear.</p>
            )}
          </div>
        </div>

        {/* Column 2: PREPARING / COOKING */}
        <div className="space-y-3">
          <div className="p-3 rounded-2xl bg-orange-100 border border-orange-300 flex items-center justify-between text-orange-900 font-bold text-sm">
            <span>PREPARING ({preparingOrders.length})</span>
            <span className="text-xs font-mono">COOKING</span>
          </div>

          <div className="space-y-3">
            {preparingOrders.map((o) => {
              const mins = getElapsedMins(o.createdAt);
              return (
                <div
                  key={o.id}
                  className="p-4 rounded-3xl bg-white border-2 border-terracotta-500 shadow-soft space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-cream-border/70 pb-2">
                    <div>
                      <span className="font-mono text-xl font-bold text-forest-900">
                        #{o.orderNumber}
                      </span>
                      <span className="font-extrabold text-sm text-terracotta-500 block">
                        {o.table?.displayName}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-1 rounded-xl font-mono text-xs font-bold ${
                        mins > 15 ? "bg-red-500 text-white animate-pulse" : "bg-orange-100 text-orange-900"
                      }`}
                    >
                      {mins}m elapsed
                    </span>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    {o.items.map((it: any) => (
                      <div key={it.id} className="font-bold text-forest-900">
                        <span className="text-terracotta-500 font-extrabold text-base mr-1.5">
                          {it.quantity}×
                        </span>
                        <span>{it.menuItem?.name}</span>
                        {it.notes && (
                          <span className="block text-xs font-semibold text-amber-800 pl-6">
                            Note: {it.notes}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {o.specialInstructions && (
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-900 text-xs font-bold">
                      Order Note: {o.specialInstructions}
                    </div>
                  )}

                  <button
                    onClick={() => handleUpdateStatus(o.id, "READY")}
                    className="w-full py-3 rounded-2xl bg-purple-700 hover:bg-purple-800 text-white font-extrabold text-sm shadow-soft flex items-center justify-center gap-2 active:scale-95 transition-transform"
                  >
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>MARK READY</span>
                  </button>
                </div>
              );
            })}
            {preparingOrders.length === 0 && (
              <p className="text-center text-xs text-muted py-8">No dishes currently cooking.</p>
            )}
          </div>
        </div>

        {/* Column 3: READY / PLATED */}
        <div className="space-y-3">
          <div className="p-3 rounded-2xl bg-purple-100 border border-purple-300 flex items-center justify-between text-purple-900 font-bold text-sm">
            <span>READY TO SERVE ({readyOrders.length})</span>
            <span className="text-xs font-mono">PLATED</span>
          </div>

          <div className="space-y-3">
            {readyOrders.map((o) => {
              const mins = getElapsedMins(o.createdAt);
              return (
                <div
                  key={o.id}
                  className="p-4 rounded-3xl bg-white border-2 border-purple-400 shadow-soft space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-cream-border/70 pb-2">
                    <div>
                      <span className="font-mono text-xl font-bold text-forest-900">
                        #{o.orderNumber}
                      </span>
                      <span className="font-extrabold text-sm text-terracotta-500 block">
                        {o.table?.displayName}
                      </span>
                    </div>
                    <span className="px-2 py-1 rounded-xl bg-purple-100 text-purple-900 font-mono text-xs font-bold">
                      Ready
                    </span>
                  </div>

                  <div className="space-y-1.5 text-sm">
                    {o.items.map((it: any) => (
                      <div key={it.id} className="font-bold text-forest-900">
                        <span className="text-purple-700 font-extrabold text-base mr-1.5">
                          {it.quantity}×
                        </span>
                        <span>{it.menuItem?.name}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleUpdateStatus(o.id, "SERVED")}
                    className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-soft flex items-center justify-center gap-2 active:scale-95 transition-transform"
                  >
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>MARK SERVED</span>
                  </button>
                </div>
              );
            })}
            {readyOrders.length === 0 && (
              <p className="text-center text-xs text-muted py-8">No orders awaiting pickup.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
