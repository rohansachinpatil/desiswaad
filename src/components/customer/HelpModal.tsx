"use client";

import React, { useState } from "react";
import { useCart } from "@/context/CartContext";
import { Bell, Receipt, CheckCircle, X, Sparkles, AlertCircle } from "lucide-react";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  const { tableSession } = useCart();
  const [loadingType, setLoadingType] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentTableNum = tableSession?.tableNumber || "T12";
  const currentTableName = tableSession?.displayName || "Table 12";

  const handleAction = async (type: "WAITER_CALLED" | "BILL_REQUESTED") => {
    setLoadingType(type);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          tableId: tableSession?.tableId,
          tableNumber: currentTableNum,
        }),
      });

      if (res.ok) {
        if (type === "WAITER_CALLED") {
          setSuccessMessage(`Assistance requested! A team member is on the way to ${currentTableName}.`);
        } else {
          setSuccessMessage(`Bill requested! Our team will bring your final bill to ${currentTableName}.`);
        }
        setTimeout(() => {
          setSuccessMessage(null);
          onClose();
        }, 2600);
      } else {
        setErrorMessage("Could not send request. Please try again or alert our staff.");
      }
    } catch {
      setErrorMessage("Network error. Please try again.");
    } finally {
      setLoadingType(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-charcoal-900/60 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-md bg-cream-50 rounded-3xl p-6 shadow-float border border-cream-border relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle decorative background glow */}
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-mustard-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-muted hover:text-charcoal-900 hover:bg-cream-100 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-forest-900 text-mustard-500 mb-3 shadow-soft">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-2xl font-bold text-forest-900">Table Assistance</h3>
          <p className="text-xs text-muted mt-1">
            Ordering from <strong className="text-forest-900 font-bold">{currentTableName}</strong>
          </p>
        </div>

        {/* Status Alerts */}
        {successMessage && (
          <div className="mb-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-sm animate-fade-in">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Action Cards */}
        <div className="space-y-3">
          {/* Call Waiter */}
          <button
            onClick={() => handleAction("WAITER_CALLED")}
            disabled={loadingType !== null}
            className="w-full p-4 rounded-2xl bg-white border border-cream-border hover:border-terracotta-500/50 hover:shadow-soft flex items-center justify-between group transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-terracotta-500/10 group-hover:bg-terracotta-500 text-terracotta-500 group-hover:text-white flex items-center justify-center transition-colors">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-charcoal-900">Call Waiter</h4>
                <p className="text-xs text-muted">Need cutlery, water, or dish recommendations</p>
              </div>
            </div>
            <span className="text-xs font-bold text-terracotta-500 group-hover:translate-x-1 transition-transform">
              {loadingType === "WAITER_CALLED" ? "Calling..." : "Call →"}
            </span>
          </button>

          {/* Request Bill */}
          <button
            onClick={() => handleAction("BILL_REQUESTED")}
            disabled={loadingType !== null}
            className="w-full p-4 rounded-2xl bg-white border border-cream-border hover:border-forest-800/50 hover:shadow-soft flex items-center justify-between group transition-all text-left"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-forest-900/10 group-hover:bg-forest-900 text-forest-900 group-hover:text-cream-50 flex items-center justify-center transition-colors">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-charcoal-900">Request Bill</h4>
                <p className="text-xs text-muted">Ready to pay? We will prepare your table total</p>
              </div>
            </div>
            <span className="text-xs font-bold text-forest-900 group-hover:translate-x-1 transition-transform">
              {loadingType === "BILL_REQUESTED" ? "Requesting..." : "Bill →"}
            </span>
          </button>
        </div>

        {/* Note */}
        <p className="text-[11px] text-center text-muted/80 mt-5">
          All requests are directly transmitted to our active restaurant staff.
        </p>
      </div>
    </div>
  );
};
