"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { Header } from "@/components/customer/Header";
import confetti from "canvas-confetti";
import {
  Trash2,
  Minus,
  Plus,
  ArrowLeft,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileText,
} from "lucide-react";

export default function CartPage() {
  const router = useRouter();
  const {
    items,
    tableSession,
    taxRate,
    subtotal,
    tax,
    total,
    totalItemCount,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [isConfirmed, setIsConfirmed] = useState(false);
  const [kitchenNote, setKitchenNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentTableDisplayName = tableSession?.displayName || "Table 12";

  const handlePlaceOrder = async () => {
    if (!isConfirmed || isSubmitting || items.length === 0) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      // Ensure we have a valid tableId
      let currentTableId = tableSession?.tableId;
      let currentSessionId = tableSession?.sessionId;

      if (!currentTableId) {
        // Fallback validate default Table 12
        const valRes = await fetch("/api/tables/validate?table=T12");
        const valData = await valRes.json();
        if (valData.valid) {
          currentTableId = valData.table.id;
          currentSessionId = valData.session.id;
        }
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId: currentTableId,
          tableSessionId: currentSessionId,
          items: items.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            options: item.options,
            notes: item.notes,
          })),
          specialInstructions: kitchenNote,
          customerName: `Guest (${currentTableDisplayName})`,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        // Trigger celebratory confetti
        try {
          confetti({
            particleCount: 80,
            spread: 60,
            origin: { y: 0.7 },
            colors: ["#E6A52B", "#D85A2A", "#123326", "#F5EFE2"],
          });
        } catch {}

        clearCart();
        router.push(`/order/${data.order.id}`);
      } else {
        setErrorMessage(data.error || "Failed to place order. Please check with staff.");
      }
    } catch {
      setErrorMessage("Network error while submitting order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-cream-100 flex flex-col">
        <Header />
        <main className="max-w-md mx-auto w-full px-4 py-12 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-20 h-20 rounded-3xl bg-cream-50 border border-cream-border flex items-center justify-center shadow-soft">
            <ShoppingBag className="w-10 h-10 text-muted/60" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-forest-900">Your cart is empty</h2>
          <p className="text-xs text-muted max-w-xs leading-relaxed">
            Add something delicious from the menu to place an order at {currentTableDisplayName}.
          </p>
          <Link
            href="/menu"
            className="mt-2 px-6 py-3 rounded-full bg-terracotta-500 hover:bg-terracotta-600 text-white font-bold text-xs shadow-glow-terracotta transition-transform active:scale-95"
          >
            Explore Menu
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col">
      <Header />

      <main className="max-w-md mx-auto w-full px-4 py-4 space-y-4">
        {/* Top Title & Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="w-10 h-10 rounded-2xl bg-white border border-cream-border text-forest-900 flex items-center justify-center shadow-soft hover:bg-cream-50 transition-colors active:scale-95"
              aria-label="Back to menu"
              title="Back to menu"
            >
              <ArrowLeft className="w-5 h-5 text-forest-900" />
            </button>
            <div>
              <h1 className="font-serif text-2xl font-bold text-forest-900">Your Order</h1>
              <p className="text-xs text-muted">
                Serving at <strong className="text-forest-900">{currentTableDisplayName}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={clearCart}
            className="text-xs text-red-600 font-semibold hover:underline px-2 py-1"
          >
            Clear all
          </button>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Order Items List */}
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-3xl bg-cream-50 border border-cream-border shadow-soft flex gap-3 items-center justify-between"
            >
              {/* Item Photo */}
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-cream-200"
              />

              {/* Item Details */}
              <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-sm bg-white border border-emerald-600 flex items-center justify-center p-0.5 shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  </div>
                  <h4 className="font-bold text-xs text-charcoal-900 truncate">
                    {item.name}
                  </h4>
                </div>

                {/* Selected Options */}
                {item.options && item.options.length > 0 && (
                  <div className="text-[10px] text-muted truncate mt-0.5">
                    {item.options.map((o) => o.valueName).join(" • ")}
                  </div>
                )}

                {/* Item Notes */}
                {item.notes && (
                  <div className="text-[10px] text-forest-800 italic truncate mt-0.5">
                    "{item.notes}"
                  </div>
                )}

                {/* Price */}
                <div className="text-xs font-extrabold text-forest-900 mt-1">
                  ₹{(item.unitPrice * item.quantity).toFixed(0)}
                  <span className="text-[10px] text-muted font-normal ml-1">
                    (₹{item.unitPrice} each)
                  </span>
                </div>
              </div>

              {/* Stepper & Delete */}
              <div className="flex flex-col items-end gap-2 shrink-0">
                <button
                  onClick={() => removeItem(item.id)}
                  className="p-1 text-muted hover:text-red-500 transition-colors"
                  aria-label="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center bg-white rounded-full px-2 py-1 border border-cream-border">
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-5 h-5 flex items-center justify-center text-charcoal-900"
                    aria-label="Decrease"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-xs font-bold px-2">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-5 h-5 flex items-center justify-center text-charcoal-900"
                    aria-label="Increase"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* General Kitchen Notes */}
        <div className="p-3.5 rounded-3xl bg-cream-50 border border-cream-border shadow-soft space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-forest-900">
            <FileText className="w-3.5 h-3.5 text-mustard-600" />
            <span>Overall Table Instructions</span>
          </div>
          <input
            type="text"
            maxLength={200}
            value={kitchenNote}
            onChange={(e) => setKitchenNote(e.target.value)}
            placeholder="e.g. Serve starters first, bring extra napkins..."
            className="w-full p-2.5 rounded-2xl bg-white border border-cream-border focus:border-forest-900 focus:outline-none text-xs text-charcoal-900 placeholder:text-muted/60"
          />
        </div>

        {/* Order Bill Summary */}
        <div className="p-4 rounded-3xl bg-cream-50 border border-cream-border shadow-soft space-y-2">
          <h3 className="font-bold text-xs text-muted uppercase tracking-wider">
            Bill Summary
          </h3>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between text-charcoal-900/80">
              <span>Subtotal ({totalItemCount} items)</span>
              <span className="font-semibold">₹{subtotal.toFixed(2)}</span>
            </div>

            <div className="flex items-center justify-between text-charcoal-900/80">
              <span className="flex items-center gap-1">
                <span>Restaurant GST ({taxRate}%)</span>
              </span>
              <span className="font-semibold">₹{tax.toFixed(2)}</span>
            </div>

            <div className="border-t border-cream-border/80 pt-2 flex items-center justify-between text-sm font-extrabold text-forest-900">
              <span>Total Payable</span>
              <span className="text-base text-terracotta-500">₹{total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* REQUIRED ORDER CONFIRMATION CHECKBOX */}
        <div className="p-4 rounded-3xl bg-white border-2 border-forest-900/20 shadow-soft space-y-1">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isConfirmed}
              onChange={(e) => setIsConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-cream-border text-terracotta-500 focus:ring-terracotta-500 cursor-pointer accent-terracotta-500"
            />
            <div className="space-y-0.5">
              <span className="font-bold text-xs text-forest-900 block">
                I confirm this order is correct
              </span>
              <span className="text-[11px] text-muted block leading-snug">
                Please check your items and special instructions before placing the order.
              </span>
            </div>
          </label>
        </div>

        {/* Place Order CTA Button */}
        <div className="pt-2">
          <button
            onClick={handlePlaceOrder}
            disabled={!isConfirmed || isSubmitting}
            className={`w-full py-4 px-6 rounded-full font-extrabold text-sm flex items-center justify-between shadow-glow-terracotta transition-all active:scale-[0.98] ${
              isConfirmed && !isSubmitting
                ? "bg-terracotta-500 hover:bg-terracotta-600 text-white cursor-pointer"
                : "bg-muted/40 text-charcoal-900/40 cursor-not-allowed shadow-none"
            }`}
          >
            <span>{isSubmitting ? "Sending to Kitchen..." : "Place Order"}</span>
            <span className="text-sm font-bold">₹{total.toFixed(2)} →</span>
          </button>

          {!isConfirmed && (
            <p className="text-[10px] text-center text-muted mt-2">
              Select the confirmation check above to enable order placement.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
