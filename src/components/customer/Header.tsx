"use client";

import React, { useState } from "react";
import { useCart } from "@/context/CartContext";
import { Logo } from "@/components/brand/Logo";
import { Bell, MapPin, Sparkles, ChevronDown } from "lucide-react";
import { HelpModal } from "./HelpModal";

export const Header: React.FC = () => {
  const { tableSession, setTableSession } = useCart();
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isTableSelectorOpen, setIsTableSelectorOpen] = useState(false);

  // Available tables for quick demo switcher if customer wants to test different tables
  const demoTables = ["T01", "T02", "T03", "T04", "T05", "T10", "T12", "T15"];

  const handleSwitchTable = async (tNum: string) => {
    try {
      const res = await fetch(`/api/tables/validate?table=${tNum}`);
      const data = await res.json();
      if (data.valid) {
        setTableSession({
          tableId: data.table.id,
          tableNumber: data.table.tableNumber,
          displayName: data.table.displayName,
          sessionId: data.session.id,
          sessionCode: data.session.sessionCode,
          qrToken: data.table.qrToken,
        });
      }
    } catch (e) {
      console.warn("Table switch failed", e);
    }
    setIsTableSelectorOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-cream-100/90 backdrop-blur-md border-b border-cream-border/60 transition-all">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          {/* Brand Logo */}
          <Logo href="/menu" variant="dark" />

          {/* Right Action: Table Badge & Waiter Bell */}
          <div className="flex items-center gap-2">
            {/* Table Badge */}
            <div className="relative">
              <button
                onClick={() => setIsTableSelectorOpen(!isTableSelectorOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-forest-900 text-cream-50 font-medium text-xs shadow-soft hover:bg-forest-800 transition-colors"
                title="Change active table"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold tracking-wide">
                  {tableSession ? tableSession.tableNumber : "TABLE 12"}
                </span>
                <ChevronDown className="w-3 h-3 text-cream-200" />
              </button>

              {/* Table Switcher Dropdown */}
              {isTableSelectorOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-float border border-cream-border p-2 z-50 animate-fade-in">
                  <div className="px-2 py-1 text-[11px] font-semibold text-muted tracking-wider uppercase">
                    Select Table
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mt-1">
                    {demoTables.map((tNum) => (
                      <button
                        key={tNum}
                        onClick={() => handleSwitchTable(tNum)}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-xl text-center transition-all ${
                          tableSession?.tableNumber === tNum
                            ? "bg-terracotta-500 text-white"
                            : "bg-cream-50 hover:bg-cream-100 text-charcoal-900"
                        }`}
                      >
                        {tNum}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Call Waiter Bell Button */}
            <button
              onClick={() => setIsHelpOpen(true)}
              className="relative p-2 rounded-full bg-cream-50 border border-cream-border text-forest-900 hover:bg-cream-200 transition-colors shadow-soft"
              aria-label="Call waiter or request bill"
              title="Call waiter or request bill"
            >
              <Bell className="w-4 h-4 text-terracotta-500" />
              <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-mustard-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-mustard-500"></span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Help Modal (Call Waiter / Request Bill) */}
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </>
  );
};
