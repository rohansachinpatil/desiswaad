"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Header } from "@/components/customer/Header";
import { HelpModal } from "@/components/customer/HelpModal";
import {
  CheckCircle2,
  Clock,
  ChefHat,
  Utensils,
  Bell,
  Receipt,
  Plus,
  RefreshCw,
} from "lucide-react";

export default function OrderTrackingPage() {
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  const fetchOrder = async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}`);
      const data = await res.json();
      if (data.order) {
        setOrder(data.order);
      }
    } catch (e) {
      console.error("Failed to fetch order", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();

    // Setup SSE Realtime updates
    const eventSource = new EventSource("/api/realtime");

    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (
          parsed.type === "ORDER_STATUS_CHANGED" &&
          (parsed.payload?.orderId === orderId ||
            parsed.payload?.orderNumber === order?.orderNumber)
        ) {
          fetchOrder();
        }
      } catch {}
    };

    return () => {
      eventSource.close();
    };
  }, [orderId]);

  const steps = [
    { key: "NEW", label: "Order Received", sub: "Sent to kitchen staff" },
    { key: "ACCEPTED", label: "Accepted by Kitchen", sub: "Chef acknowledged order" },
    { key: "PREPARING", label: "Preparing", sub: "Fresh ingredients cooking" },
    { key: "READY", label: "Ready to Serve", sub: "Plated & warm" },
    { key: "SERVED", label: "Served", sub: "Enjoy your food at table" },
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case "NEW":
        return 0;
      case "ACCEPTED":
        return 1;
      case "PREPARING":
        return 2;
      case "READY":
        return 3;
      case "SERVED":
      case "COMPLETED":
        return 4;
      default:
        return 0;
    }
  };

  const currentStepIdx = getStepIndex(order?.status || "NEW");

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col">
      <Header />

      <main className="max-w-md mx-auto w-full px-4 py-4 space-y-5">
        {/* Header Title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold text-forest-900">Live Order Tracking</h1>
            <p className="text-xs text-muted">
              Order <strong className="text-forest-900">#{order?.orderNumber || "DS1024"}</strong> • {order?.table?.displayName || "Table 12"}
            </p>
          </div>

          <button
            onClick={fetchOrder}
            className="p-2 rounded-full bg-cream-50 border border-cream-border text-forest-900 hover:bg-cream-200 transition-colors"
            title="Refresh status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Live Status Timeline Card */}
        <div className="p-5 rounded-3xl bg-cream-50 border border-cream-border shadow-soft space-y-6">
          <div className="flex items-center justify-between border-b border-cream-border/70 pb-3">
            <span className="text-xs font-bold text-forest-900 uppercase tracking-wider">
              Current Stage
            </span>
            <span className="px-3 py-1 rounded-full bg-forest-900 text-mustard-400 font-extrabold text-xs shadow-soft">
              {order?.status || "NEW"}
            </span>
          </div>

          {/* Stepper */}
          <div className="relative pl-7 space-y-6">
            {/* Vertical Line */}
            <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-cream-border" />

            {steps.map((step, idx) => {
              const isCompleted = idx < currentStepIdx;
              const isCurrent = idx === currentStepIdx;

              return (
                <div key={step.key} className="relative flex items-start gap-3.5">
                  {/* Step Icon Badge */}
                  <div
                    className={`absolute -left-7 top-0 w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                      isCompleted
                        ? "bg-emerald-600 text-white"
                        : isCurrent
                        ? "bg-terracotta-500 text-white ring-4 ring-terracotta-500/20 animate-pulse"
                        : "bg-cream-200 text-muted border border-cream-border"
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <span className="text-[10px] font-bold">{idx + 1}</span>
                    )}
                  </div>

                  {/* Step Label */}
                  <div className="pt-0.5">
                    <h4
                      className={`text-xs font-bold ${
                        isCurrent
                          ? "text-terracotta-500 text-sm font-extrabold"
                          : isCompleted
                          ? "text-forest-900"
                          : "text-muted"
                      }`}
                    >
                      {step.label}
                    </h4>
                    <p className="text-[11px] text-muted">{step.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ordered Items Summary */}
        <div className="p-4 rounded-3xl bg-cream-50 border border-cream-border shadow-soft space-y-3">
          <h3 className="font-bold text-xs text-muted uppercase tracking-wider">
            Items in this Order
          </h3>

          <div className="space-y-2">
            {order?.items?.map((item: any) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs py-1 border-b border-cream-border/50 last:border-none"
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold text-forest-900">{item.quantity}×</span>
                  <span className="text-charcoal-900 font-medium">
                    {item.menuItem?.name || "Dish"}
                  </span>
                </div>
                <span className="font-semibold text-forest-900">
                  ₹{item.totalItemPrice.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-cream-border pt-2 flex items-center justify-between text-xs font-bold text-forest-900">
            <span>Order Total (Inc. Tax)</span>
            <span className="text-sm text-terracotta-500">
              ₹{order?.total ? order.total.toFixed(2) : "0.00"}
            </span>
          </div>
        </div>

        {/* Quick Table Actions: Add Items, Call Waiter, Request Bill */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <Link
            href="/menu"
            className="p-3 rounded-2xl bg-white border border-cream-border hover:border-forest-900 shadow-soft flex flex-col items-center justify-center gap-1.5 text-center active:scale-95 transition-all"
          >
            <Plus className="w-5 h-5 text-forest-900" />
            <span className="text-[11px] font-bold text-charcoal-900 leading-tight">
              Add More
            </span>
          </Link>

          <button
            onClick={() => setIsHelpOpen(true)}
            className="p-3 rounded-2xl bg-white border border-cream-border hover:border-terracotta-500 shadow-soft flex flex-col items-center justify-center gap-1.5 text-center active:scale-95 transition-all"
          >
            <Bell className="w-5 h-5 text-terracotta-500" />
            <span className="text-[11px] font-bold text-charcoal-900 leading-tight">
              Call Waiter
            </span>
          </button>

          <button
            onClick={() => setIsHelpOpen(true)}
            className="p-3 rounded-2xl bg-white border border-cream-border hover:border-forest-900 shadow-soft flex flex-col items-center justify-center gap-1.5 text-center active:scale-95 transition-all"
          >
            <Receipt className="w-5 h-5 text-mustard-600" />
            <span className="text-[11px] font-bold text-charcoal-900 leading-tight">
              Request Bill
            </span>
          </button>
        </div>
      </main>

      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </div>
  );
}
