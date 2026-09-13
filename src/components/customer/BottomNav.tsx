"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Utensils, ShoppingBag, Clock, Bell } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { HelpModal } from "./HelpModal";

export const BottomNav: React.FC = () => {
  const pathname = usePathname();
  const { totalItemCount } = useCart();
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // If on admin route, don't show customer bottom nav
  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-cream-50/95 backdrop-blur-md border-t border-cream-border py-2 px-4 shadow-float">
        <div className="max-w-md mx-auto flex items-center justify-around">
          {/* Home */}
          <Link
            href="/menu"
            className={`flex flex-col items-center gap-1 transition-colors ${
              pathname === "/menu" || pathname === "/"
                ? "text-terracotta-500 font-bold"
                : "text-muted hover:text-charcoal-900"
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] tracking-wide">Home</span>
          </Link>

          {/* Menu */}
          <Link
            href="/menu"
            className={`flex flex-col items-center gap-1 transition-colors ${
              pathname.startsWith("/category")
                ? "text-terracotta-500 font-bold"
                : "text-muted hover:text-charcoal-900"
            }`}
          >
            <Utensils className="w-5 h-5" />
            <span className="text-[10px] tracking-wide">Menu</span>
          </Link>

          {/* Cart with Floating Badge */}
          <Link
            href="/cart"
            className="relative flex flex-col items-center -mt-5 group"
          >
            <div className="w-12 h-12 rounded-full bg-forest-900 group-hover:bg-forest-800 text-cream-50 flex items-center justify-center shadow-float border-2 border-cream-50 transition-transform active:scale-95">
              <ShoppingBag className="w-5 h-5 text-mustard-500" />
              {totalItemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-terracotta-500 text-white text-[10px] font-bold flex items-center justify-center shadow-soft">
                  {totalItemCount}
                </span>
              )}
            </div>
            <span
              className={`text-[10px] tracking-wide mt-1 ${
                pathname === "/cart" ? "text-terracotta-500 font-bold" : "text-muted"
              }`}
            >
              Cart
            </span>
          </Link>

          {/* Orders Tracking */}
          <Link
            href="/order/history"
            className={`flex flex-col items-center gap-1 transition-colors ${
              pathname.startsWith("/order")
                ? "text-terracotta-500 font-bold"
                : "text-muted hover:text-charcoal-900"
            }`}
          >
            <Clock className="w-5 h-5" />
            <span className="text-[10px] tracking-wide">Orders</span>
          </Link>

          {/* Table Help / Waiter */}
          <button
            onClick={() => setIsHelpOpen(true)}
            className="flex flex-col items-center gap-1 text-muted hover:text-charcoal-900 transition-colors"
          >
            <Bell className="w-5 h-5 text-mustard-600" />
            <span className="text-[10px] tracking-wide">Help</span>
          </button>
        </div>
      </nav>

      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </>
  );
};
