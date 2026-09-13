"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { Logo } from "@/components/brand/Logo";
import { BotanicalCorner } from "@/components/brand/BotanicalDecoration";
import { ArrowRight, MapPin, Sparkles, CheckCircle2, ChevronRight, QrCode } from "lucide-react";

function LandingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setTableSession, tableSession } = useCart();

  const [loading, setLoading] = useState(true);
  const [detectedTable, setDetectedTable] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const tableParam = searchParams.get("table");
  const tokenParam = searchParams.get("token");

  useEffect(() => {
    async function validateTable() {
      if (tableParam || tokenParam) {
        try {
          const query = tableParam ? `table=${tableParam}` : `token=${tokenParam}`;
          const res = await fetch(`/api/tables/validate?${query}`);
          const data = await res.json();

          if (data.valid) {
            setDetectedTable(data.table);
            setTableSession({
              tableId: data.table.id,
              tableNumber: data.table.tableNumber,
              displayName: data.table.displayName,
              sessionId: data.session.id,
              sessionCode: data.session.sessionCode,
              qrToken: data.table.qrToken,
            });
          } else {
            setError(data.error || "Could not identify this table QR.");
          }
        } catch {
          setError("Failed to connect to table. Please scan the QR code again.");
        } finally {
          setLoading(false);
        }
      } else {
        // No table query provided in URL: check if already has active table session or default to Table 12
        setLoading(false);
      }
    }

    validateTable();
  }, [tableParam, tokenParam]);

  const handleStartOrdering = () => {
    router.push("/menu");
  };

  const handleSelectDemoTable = async (tNum: string) => {
    setLoading(true);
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
        router.push("/menu");
      }
    } catch {
      router.push("/menu");
    } finally {
      setLoading(false);
    }
  };

  const currentTableDisplayName =
    detectedTable?.displayName || tableSession?.displayName || "Table 12";

  return (
    <main className="min-h-screen relative flex flex-col justify-between max-w-md mx-auto p-5 bg-cream-100 overflow-hidden">
      {/* Botanical Corner Motifs */}
      <BotanicalCorner position="top-right" opacity="opacity-10" />
      <BotanicalCorner position="bottom-left" opacity="opacity-10" />

      {/* Top Header */}
      <div className="pt-4 flex items-center justify-between z-10">
        <Logo variant="dark" />
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-900/10 text-forest-900 text-xs font-semibold">
          <MapPin className="w-3.5 h-3.5 text-terracotta-500" />
          <span>Nashik</span>
        </div>
      </div>

      {/* Middle Hero Visual (Matching Screen 1 of Reference UI) */}
      <div className="my-auto py-6 space-y-6 z-10">
        {/* Large Food Presentation Image */}
        <div className="relative aspect-[4/3] rounded-4xl overflow-hidden shadow-float border-2 border-white bg-cream-200">
          <img
            src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1000&q=80"
            alt="Desi Swaad Fresh Food"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950/70 via-transparent to-black/10" />

          {/* Table Detected Floating Badge */}
          <div className="absolute top-4 left-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md shadow-soft border border-cream-border">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-extrabold text-forest-900 uppercase tracking-wider">
              {currentTableDisplayName} Connected
            </span>
          </div>

          <div className="absolute bottom-4 left-4 right-4 text-white">
            <span className="text-[11px] font-bold uppercase tracking-widest text-mustard-400">
              Freshly Prepared • Dine-In
            </span>
            <p className="text-xs text-cream-200 mt-0.5">
              Order directly from your seat with zero wait time.
            </p>
          </div>
        </div>

        {/* Text Area */}
        <div className="space-y-2 text-center">
          <h1 className="font-serif text-3xl font-bold text-forest-900 tracking-tight leading-tight">
            Your Favorite Meals, <br />
            Served at <span className="text-terracotta-500">Your Table</span>
          </h1>
          <p className="text-xs text-muted max-w-xs mx-auto leading-relaxed">
            Discover delicious handcrafted sandwiches, ramen, pizzas, pastas, and coolers — all in one app.
          </p>
        </div>

        {/* Table Confirmation Card */}
        <div className="p-4 rounded-2xl bg-cream-50 border border-cream-border shadow-soft flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-forest-900 text-mustard-500 flex items-center justify-center font-serif font-bold text-base shadow-soft">
              DS
            </div>
            <div className="text-left">
              <span className="text-[10px] uppercase font-bold text-muted tracking-wider block">
                Ordering Destination
              </span>
              <span className="font-bold text-sm text-forest-900">
                {currentTableDisplayName} (Dine-In)
              </span>
            </div>
          </div>

          <span className="flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Active
          </span>
        </div>
      </div>

      {/* Bottom CTA (Matching Pill Button in Reference Screen 1) */}
      <div className="pb-6 space-y-4 z-10">
        <button
          onClick={handleStartOrdering}
          className="w-full flex items-center justify-between p-2 pl-6 pr-2 rounded-full bg-terracotta-500 hover:bg-terracotta-600 text-white font-bold text-sm shadow-glow-terracotta transition-all active:scale-[0.98] group"
        >
          <span className="text-sm font-extrabold tracking-wide">Start Ordering</span>
          <div className="w-11 h-11 rounded-full bg-white text-terracotta-500 flex items-center justify-center shadow-soft group-hover:translate-x-1 transition-transform">
            <ArrowRight className="w-5 h-5 stroke-[2.5]" />
          </div>
        </button>

        {/* Alternative Table switcher for testing */}
        <div className="flex items-center justify-center gap-2 text-[11px] text-muted">
          <span>Switch table:</span>
          {["T01", "T02", "T12", "T15"].map((t) => (
            <button
              key={t}
              onClick={() => handleSelectDemoTable(t)}
              className="px-2 py-0.5 rounded-md bg-cream-50 hover:bg-white text-forest-900 font-bold border border-cream-border transition-colors"
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function LandingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream-100 flex items-center justify-center text-forest-900">Loading Desi Swaad...</div>}>
      <LandingContent />
    </Suspense>
  );
}
