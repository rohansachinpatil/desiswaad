import React from "react";
import Link from "next/link";

interface LogoProps {
  variant?: "dark" | "light" | "compact";
  className?: string;
  href?: string;
}

export const Logo: React.FC<LogoProps> = ({
  variant = "dark",
  className = "",
  href = "/",
}) => {
  const isLight = variant === "light";
  const isCompact = variant === "compact";

  const content = (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Brand Icon: Stylized Brass Kalash / Flame in Mustard & Forest */}
      <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-forest-900 border border-mustard-500/30 shadow-soft overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-tr from-forest-950 via-forest-900 to-forest-800" />
        
        {/* Subtle ornamental glow */}
        <div className="absolute -top-1 -right-1 w-5 h-5 bg-mustard-500/20 rounded-full blur-sm" />
        
        <svg
          viewBox="0 0 24 24"
          className="w-6 h-6 relative z-10 text-mustard-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Leaf / Flame stylized restaurant emblem */}
          <path d="M12 2C6.5 6 4 11.5 4 16c0 3.87 3.13 7 7 7s7-3.13 7-7c0-2.5-1-6.5-6-14z" />
          <path d="M12 12c0 2.5 1.5 4 3 5" stroke="#F5EFE2" strokeWidth="1.5" />
          <circle cx="12" cy="7" r="1" fill="#E6A52B" />
        </svg>
      </div>

      <div className="flex flex-col text-left leading-tight">
        <span
          className={`font-serif tracking-wide font-bold uppercase ${
            isCompact ? "text-base" : "text-lg md:text-xl"
          } ${isLight ? "text-cream-50" : "text-forest-900"}`}
        >
          DESI <span className="text-mustard-500">SWAAD</span>
        </span>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-terracotta-500" />
          <span
            className={`font-sans tracking-widest uppercase text-[10px] font-semibold ${
              isLight ? "text-cream-200/80" : "text-forest-800/80"
            }`}
          >
            The Eatery
          </span>
          <span className="text-[9px] text-mustard-600/70 font-medium">Nashik</span>
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-block hover:opacity-95 transition-opacity">
        {content}
      </Link>
    );
  }

  return content;
};
