"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import {
  LayoutDashboard,
  BellRing,
  ChefHat,
  Grid,
  QrCode,
  UtensilsCrossed,
  Layers,
  BarChart3,
  Settings,
  LogOut,
  ExternalLink,
} from "lucide-react";

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Live Orders", href: "/admin/orders", icon: BellRing, badge: "Live" },
    { label: "Kitchen KDS", href: "/admin/kitchen", icon: ChefHat },
    { label: "Tables & Sessions", href: "/admin/tables", icon: Grid },
    { label: "QR Generator", href: "/admin/qr", icon: QrCode },
    { label: "Menu Catalog", href: "/admin/menu", icon: UtensilsCrossed },
    { label: "Categories", href: "/admin/categories", icon: Layers },
    { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.push("/admin/login");
  };

  return (
    <aside className="w-64 bg-forest-950 text-cream-100 flex flex-col justify-between shrink-0 border-r border-forest-800 min-h-screen">
      {/* Brand Header */}
      <div className="p-5 border-b border-forest-800/80">
        <Logo variant="light" href="/admin/dashboard" />
        <div className="mt-3 px-3 py-1.5 rounded-xl bg-forest-900/80 border border-mustard-500/20 flex items-center justify-between text-[11px]">
          <span className="text-mustard-400 font-bold uppercase tracking-wider">
            Restaurant Admin
          </span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all ${
                isActive
                  ? "bg-terracotta-500 text-white shadow-soft font-bold"
                  : "text-cream-200/80 hover:bg-forest-900 hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-mustard-400"}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="px-1.5 py-0.5 rounded-md bg-mustard-500 text-forest-950 text-[9px] font-extrabold uppercase animate-pulse">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Footer Actions */}
      <div className="p-3 border-t border-forest-800/80 space-y-1.5">
        {/* View Customer Website Link */}
        <Link
          href="/menu?table=T12"
          target="_blank"
          className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs text-cream-200/70 hover:text-white hover:bg-forest-900 transition-colors"
        >
          <span className="flex items-center gap-2">
            <ExternalLink className="w-3.5 h-3.5 text-mustard-500" />
            <span>Customer View (T12)</span>
          </span>
          <span className="text-[10px] text-muted">↗</span>
        </Link>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors text-left"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};
