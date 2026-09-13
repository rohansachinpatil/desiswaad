"use client";

import React from "react";
import Image from "next/image";
import { Plus, Flame, Sparkles, Heart } from "lucide-react";
import { useCart } from "@/context/CartContext";

export interface MenuItemData {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isVegetarian: boolean;
  isBestseller: boolean;
  isSpicy: boolean;
  spiceLevel: number;
  preparationTime?: number;
  options?: any[];
}

interface MenuItemCardProps {
  item: MenuItemData;
  onSelect: (item: MenuItemData) => void;
}

export const MenuItemCard: React.FC<MenuItemCardProps> = ({ item, onSelect }) => {
  const { items, addToCart } = useCart();

  // Check if this item is currently in cart
  const inCartItems = items.filter((i) => i.menuItemId === item.id);
  const totalQtyInCart = inCartItems.reduce((sum, i) => sum + i.quantity, 0);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!item.isAvailable) return;

    // If item has customizable options, open modal instead
    if (item.options && item.options.length > 0) {
      onSelect(item);
      return;
    }

    addToCart(
      {
        id: item.id,
        name: item.name,
        price: item.price,
        imageUrl: item.imageUrl,
        isVegetarian: item.isVegetarian,
      },
      1
    );
  };

  return (
    <div
      onClick={() => onSelect(item)}
      className="group relative bg-cream-50 rounded-3xl p-3 border border-cream-border hover:border-terracotta-500/40 hover:shadow-soft transition-all cursor-pointer flex flex-col justify-between"
    >
      {/* Top Image Container */}
      <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-cream-200">
        <img
          src={item.imageUrl}
          alt={item.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 z-10">
          {item.isBestseller && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-forest-900 text-mustard-500 text-[10px] font-bold shadow-soft">
              <Sparkles className="w-2.5 h-2.5" />
              Bestseller
            </span>
          )}
          {item.isSpicy && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-terracotta-500 text-white text-[10px] font-bold shadow-soft">
              <Flame className="w-2.5 h-2.5" />
              Spicy
            </span>
          )}
        </div>

        {/* Price Floating Tag */}
        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-forest-950/85 backdrop-blur-md text-cream-50 font-bold text-xs shadow-soft">
          ₹{item.price}
        </div>

        {/* Veg Symbol Indicator */}
        <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-md bg-white/90 backdrop-blur-sm border border-emerald-600 flex items-center justify-center p-0.5">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
        </div>

        {!item.isAvailable && (
          <div className="absolute inset-0 bg-charcoal-900/70 backdrop-blur-xs flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-red-600 text-white text-[11px] font-bold uppercase tracking-wider">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Item Info */}
      <div className="pt-3 pb-1 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-sm text-charcoal-900 group-hover:text-forest-900 transition-colors line-clamp-1">
            {item.name}
          </h3>
          <p className="text-[11px] text-muted line-clamp-2 mt-1 leading-relaxed">
            {item.description}
          </p>
        </div>

        {/* Bottom Action Area */}
        <div className="pt-3 flex items-center justify-between mt-auto">
          <div className="text-xs font-semibold text-muted">
            {item.preparationTime || 15} mins
          </div>

          <button
            onClick={handleQuickAdd}
            disabled={!item.isAvailable}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-90 ${
              totalQtyInCart > 0
                ? "bg-forest-900 text-cream-50 border border-mustard-500/50"
                : "bg-terracotta-500 hover:bg-terracotta-600 text-white shadow-soft"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{totalQtyInCart > 0 ? `Add (${totalQtyInCart})` : "Add"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
