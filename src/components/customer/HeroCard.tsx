import React from "react";
import Image from "next/image";
import { Sparkles, UtensilsCrossed, ArrowRight } from "lucide-react";

interface HeroCardProps {
  onExploreClick?: () => void;
  tableName?: string;
}

export const HeroCard: React.FC<HeroCardProps> = ({ onExploreClick, tableName = "Table 12" }) => {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-forest-900 text-cream-50 p-5 shadow-float border border-forest-800">
      {/* Background rich food photography with gradient overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity scale-105 transition-transform duration-700 hover:scale-100"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1200&q=80')`,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-900/90 to-forest-900/40" />

      {/* Content */}
      <div className="relative z-10 space-y-3">
        {/* Table & Dine-in Pill */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-800/80 border border-mustard-500/30 text-cream-100 text-xs font-semibold backdrop-blur-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Ordering for {tableName}</span>
          <span className="text-mustard-400">• Fresh & Fast</span>
        </div>

        {/* Heading */}
        <h2 className="font-serif text-2xl sm:text-3xl font-bold leading-snug tracking-tight">
          Made fresh. <br />
          <span className="text-mustard-500">Served at your table.</span>
        </h2>

        <p className="text-cream-200/90 text-xs sm:text-sm max-w-[260px] leading-relaxed">
          Explore our menu and order directly from your seat. No waiting in lines.
        </p>

        {/* CTA Button */}
        <div className="pt-1">
          <button
            onClick={onExploreClick}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-terracotta-500 hover:bg-terracotta-600 text-white font-bold text-xs shadow-glow-terracotta transition-all active:scale-95"
          >
            <span>Explore Menu</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
