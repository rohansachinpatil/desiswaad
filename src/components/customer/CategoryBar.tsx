"use client";

import React from "react";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
}

interface CategoryBarProps {
  categories: CategoryItem[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}

export const CategoryBar: React.FC<CategoryBarProps> = ({
  categories,
  selectedSlug,
  onSelect,
}) => {
  const allCategories = [{ id: "all", name: "All", slug: "all", icon: "✨" }, ...categories];

  return (
    <div className="w-full">
      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-2 px-1">
        {allCategories.map((cat) => {
          const isSelected = selectedSlug === cat.slug;
          return (
            <button
              key={cat.id}
              onClick={() => onSelect(cat.slug)}
              className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all active:scale-95 select-none ${
                isSelected
                  ? "bg-forest-900 text-cream-50 shadow-soft border border-forest-800"
                  : "bg-cream-50 text-charcoal-900 border border-cream-border hover:bg-white hover:border-forest-800/30"
              }`}
            >
              <span className="text-sm">{cat.icon || "🍽️"}</span>
              <span className="tracking-wide">{cat.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
