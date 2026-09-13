"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/customer/Header";
import { useCart } from "@/context/CartContext";
import { Clock, ArrowRight, Utensils, RefreshCw } from "lucide-react";

export default function OrderHistoryPage() {
  const { tableSession } = useCart();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTableOrders = async () => {
    setLoading(true);
    try {
      const q = tableSession?.sessionId
        ? `sessionId=${tableSession.sessionId}`
        : tableSession?.tableId
        ? `tableId=${tableSession.tableId}`
        : "";

      const res = await fetch(`/api/orders?${q}`);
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
    fetchTableOrders();
  }, [tableSession]);

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col">
      <Header />

      <main className="max-w-md mx-auto w-full px-4 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold text-forest-900">Table Orders</h1>
            <p className="text-xs text-muted">
              Orders placed for <strong className="text-forest-900">{tableSession?.displayName || "Table 12"}</strong>
            </p>
          </div>
          <button
            onClick={fetchTableOrders}
            className="p-2 rounded-full bg-cream-50 border border-cream-border text-forest-900"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-28 rounded-3xl bg-cream-50 animate-pulse border border-cream-border" />
            ))}
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                className="p-4 rounded-3xl bg-cream-50 border border-cream-border shadow-soft space-y-3"
              >
                <div className="flex items-center justify-between border-b border-cream-border/60 pb-2.5">
                  <div>
                    <span className="text-xs font-serif font-bold text-forest-900">
                      Order #{o.orderNumber}
                    </span>
                    <span className="text-[10px] text-muted block">
                      {new Date(o.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-forest-900 text-mustard-400">
                    {o.status}
                  </span>
                </div>

                <div className="text-xs text-charcoal-900/80 space-y-1">
                  {o.items.map((it: any) => (
                    <div key={it.id} className="flex justify-between">
                      <span>{it.quantity}× {it.menuItem?.name}</span>
                      <span className="font-semibold">₹{it.totalItemPrice.toFixed(0)}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-cream-border/60 pt-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-forest-900">
                    Total: ₹{o.total.toFixed(2)}
                  </span>
                  <Link
                    href={`/order/${o.id}/tracking`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-terracotta-500 hover:underline"
                  >
                    <span>Track Live</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 px-4 rounded-3xl bg-cream-50 border border-cream-border">
            <Clock className="w-10 h-10 text-muted/50 mx-auto mb-2" />
            <h4 className="font-bold text-sm text-charcoal-900">No active orders yet</h4>
            <p className="text-xs text-muted mt-1">
              Any order placed at your table will appear here in real time.
            </p>
            <Link
              href="/menu"
              className="mt-3 inline-block px-5 py-2.5 rounded-full bg-terracotta-500 text-white text-xs font-bold shadow-soft"
            >
              Order Now
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
