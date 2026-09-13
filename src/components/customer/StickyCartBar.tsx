"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { ShoppingBag, ArrowRight } from "lucide-react";

export const StickyCartBar: React.FC = () => {
  const pathname = usePathname();
  const { totalItemCount, subtotal } = useCart();

  // Hide floating cart bar when on cart page, checkout/order pages, or admin panel
  if (
    totalItemCount === 0 ||
    pathname === "/cart" ||
    pathname.startsWith("/order") ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }

  return (
    <div className="fixed bottom-16 left-0 right-0 z-30 p-3 pointer-events-none animate-fade-in">
      <div className="max-w-md mx-auto pointer-events-auto">
        <Link
          href="/cart"
          className="w-full flex items-center justify-between p-3.5 px-5 rounded-full bg-terracotta-500 hover:bg-terracotta-600 text-white font-bold shadow-glow-terracotta transition-all active:scale-[0.98]"
        >
          {/* Left item count */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-xs text-cream-100 font-medium">
                {totalItemCount} {totalItemCount === 1 ? "Item" : "Items"}
              </span>
              <span className="text-sm font-extrabold tracking-wide">
                ₹{subtotal.toFixed(0)}
              </span>
            </div>
          </div>

          {/* Right Action */}
          <div className="flex items-center gap-1 text-xs uppercase tracking-wider font-bold">
            <span>View Cart</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </Link>
      </div>
    </div>
  );
};
