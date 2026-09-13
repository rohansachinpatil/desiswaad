"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Header } from "@/components/customer/Header";
import { CheckCircle2, Clock, ChefHat, ArrowRight, UtensilsCrossed } from "lucide-react";

export default function OrderConfirmedPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchOrder() {
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        const data = await res.json();
        if (data.order) {
          setOrder(data.order);
        }
      } catch (e) {
        console.error("Failed to load order", e);
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [orderId]);

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col">
      <Header />

      <main className="max-w-md mx-auto w-full px-4 py-8 flex flex-col items-center justify-center text-center space-y-5">
        {/* Animated Celebration Icon */}
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-emerald-100 border-4 border-emerald-500/20 flex items-center justify-center shadow-float">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 animate-fade-in" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-mustard-500 text-forest-950 flex items-center justify-center shadow-soft">
            <ChefHat className="w-4 h-4" />
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1">
          <span className="text-[11px] font-bold text-emerald-700 tracking-widest uppercase bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Order Sent to Kitchen
          </span>
          <h1 className="font-serif text-3xl font-bold text-forest-900 pt-1">
            Order Confirmed!
          </h1>
          <p className="text-xs text-muted max-w-xs leading-relaxed">
            Your chef has received your order and preparation is starting.
          </p>
        </div>

        {/* Order Details Card */}
        <div className="w-full p-5 rounded-3xl bg-cream-50 border border-cream-border shadow-soft text-left space-y-3">
          <div className="flex items-center justify-between border-b border-cream-border/70 pb-3">
            <div>
              <span className="text-[10px] uppercase font-bold text-muted tracking-wider block">
                Order Reference
              </span>
              <span className="font-serif font-bold text-xl text-forest-900">
                #{order?.orderNumber || "DS1024"}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-muted tracking-wider block">
                Destination
              </span>
              <span className="font-bold text-sm text-terracotta-500">
                {order?.table?.displayName || "Table 12"}
              </span>
            </div>
          </div>

          <div className="text-xs text-charcoal-900/90 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-muted">Status:</span>
              <span className="font-bold text-forest-900 uppercase">
                {order?.status || "NEW"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Total Amount:</span>
              <span className="font-bold text-forest-900">
                ₹{order?.total ? order.total.toFixed(2) : "0.00"}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full space-y-3 pt-2">
          <Link
            href={`/order/${orderId}/tracking`}
            className="w-full py-4 px-6 rounded-full bg-forest-900 hover:bg-forest-800 text-cream-50 font-bold text-sm shadow-soft flex items-center justify-between transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-mustard-500" />
              <span>Track Live Preparation</span>
            </div>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/menu"
            className="w-full py-3 px-6 rounded-full bg-cream-50 hover:bg-white text-forest-900 font-bold text-xs border border-cream-border flex items-center justify-center transition-all active:scale-[0.98]"
          >
            Add More Items to Table
          </Link>
        </div>
      </main>
    </div>
  );
}
