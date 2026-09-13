"use client";

import React, { useState, useEffect } from "react";
import { MenuItemData } from "./MenuItemCard";
import { useCart, SelectedOption } from "@/context/CartContext";
import { X, Minus, Plus, Heart, Sparkles, Flame, Check } from "lucide-react";

interface ItemCustomizerModalProps {
  item: MenuItemData | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ItemCustomizerModal: React.FC<ItemCustomizerModalProps> = ({
  item,
  isOpen,
  onClose,
}) => {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<SelectedOption[]>([]);
  const [specialNotes, setSpecialNotes] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);

  // Initialize default options and reset quantity whenever item or modal opens
  useEffect(() => {
    if (isOpen && item) {
      const defaults: SelectedOption[] = [];
      if (item.options && Array.isArray(item.options)) {
        item.options.forEach((group: any) => {
          const defaultVal =
            group.values?.find((v: any) => v.isDefault) ||
            (group.isRequired ? group.values?.[0] : null);
          if (defaultVal) {
            defaults.push({
              optionName: group.name,
              valueName: defaultVal.name,
              price: defaultVal.price,
            });
          }
        });
      }
      setSelectedOptions(defaults);
      setQuantity(1);
      setSpecialNotes("");
    }
  }, [item, isOpen]);

  if (!isOpen || !item) return null;

  // Toggle or select option
  const handleOptionToggle = (group: any, value: any) => {
    if (group.maxSelect === 1) {
      // Single select (radio behavior)
      setSelectedOptions((prev) => [
        ...prev.filter((o) => o.optionName !== group.name),
        { optionName: group.name, valueName: value.name, price: value.price },
      ]);
    } else {
      // Multi select (checkbox behavior)
      const exists = selectedOptions.some(
        (o) => o.optionName === group.name && o.valueName === value.name
      );
      if (exists) {
        setSelectedOptions((prev) =>
          prev.filter((o) => !(o.optionName === group.name && o.valueName === value.name))
        );
      } else {
        const currentGroupCount = selectedOptions.filter(
          (o) => o.optionName === group.name
        ).length;
        if (currentGroupCount < (group.maxSelect || 99)) {
          setSelectedOptions((prev) => [
            ...prev,
            { optionName: group.name, valueName: value.name, price: value.price },
          ]);
        }
      }
    }
  };

  const isOptionSelected = (groupName: string, valueName: string) => {
    return selectedOptions.some(
      (o) => o.optionName === groupName && o.valueName === valueName
    );
  };

  const optionsTotalPrice = selectedOptions.reduce((sum, o) => sum + o.price, 0);
  const calculatedUnitPrice = item.price + optionsTotalPrice;
  const calculatedTotal = calculatedUnitPrice * quantity;

  const handleAddToCart = () => {
    addToCart(
      {
        id: item.id,
        name: item.name,
        price: item.price,
        imageUrl: item.imageUrl,
        isVegetarian: item.isVegetarian,
      },
      quantity,
      selectedOptions,
      specialNotes
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-charcoal-900/60 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-md max-h-[92vh] flex flex-col bg-cream-50 rounded-t-3xl sm:rounded-3xl shadow-float border border-cream-border overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top Bar over Image */}
        <div className="relative w-full h-64 bg-cream-200 shrink-0">
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900/70 via-transparent to-black/30" />

          {/* Top Actions */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-md text-charcoal-900 flex items-center justify-center shadow-soft active:scale-95 transition-transform"
              aria-label="Back"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              onClick={() => setIsFavorite(!isFavorite)}
              className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center shadow-soft active:scale-95 transition-transform"
              aria-label="Favorite"
            >
              <Heart
                className={`w-5 h-5 transition-colors ${
                  isFavorite ? "text-red-500 fill-red-500" : "text-charcoal-900"
                }`}
              />
            </button>
          </div>

          {/* Title & Price on Image Overlay */}
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="w-4 h-4 rounded bg-white border border-emerald-600 flex items-center justify-center p-0.5">
                <div className="w-2 h-2 rounded-full bg-emerald-600" />
              </div>
              <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-300">
                100% Pure Veg
              </span>
            </div>
            <h2 className="font-serif text-2xl font-bold leading-tight">{item.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl font-bold text-mustard-400">₹{item.price}</span>
              {optionsTotalPrice > 0 && (
                <span className="text-xs text-cream-200">
                  (+₹{optionsTotalPrice} extras)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5">
          {/* Description */}
          <div>
            <h4 className="text-xs font-bold text-muted uppercase tracking-wider mb-1">
              Description
            </h4>
            <p className="text-xs text-charcoal-900/90 leading-relaxed">
              {item.description}
            </p>
          </div>

          {/* Options & Add-ons */}
          {item.options &&
            item.options.map((group: any) => (
              <div key={group.id || group.name} className="border-t border-cream-border/70 pt-4">
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="font-bold text-sm text-forest-900">{group.name}</h4>
                  <span className="text-[11px] text-muted font-medium">
                    {group.maxSelect === 1 ? "Choose 1" : "Optional"}
                  </span>
                </div>

                <div className="space-y-2">
                  {group.values?.map((val: any) => {
                    const selected = isOptionSelected(group.name, val.name);
                    return (
                      <div
                        key={val.name}
                        onClick={() => handleOptionToggle(group, val)}
                        className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                          selected
                            ? "bg-white border-forest-900 shadow-soft"
                            : "bg-cream-50 border-cream-border hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                              selected
                                ? "bg-forest-900 border-forest-900 text-cream-50"
                                : "border-muted/50"
                            }`}
                          >
                            {selected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                          <span className="text-xs font-semibold text-charcoal-900">
                            {val.name}
                          </span>
                        </div>

                        <span className="text-xs font-bold text-forest-800">
                          {val.price > 0 ? `+₹${val.price}` : "Free"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

          {/* Special Instructions (Max 200 chars) */}
          <div className="border-t border-cream-border/70 pt-4">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="special-notes" className="font-bold text-sm text-forest-900">
                Special Instructions
              </label>
              <span className="text-[10px] text-muted font-medium">
                {specialNotes.length}/200
              </span>
            </div>
            <textarea
              id="special-notes"
              rows={2}
              maxLength={200}
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder="e.g. Less spicy, no onion, extra crispy..."
              className="w-full p-3 rounded-2xl bg-white border border-cream-border focus:border-forest-900 focus:outline-none text-xs text-charcoal-900 placeholder:text-muted/60 transition-colors"
            />
          </div>
        </div>

        {/* Sticky Bottom Bar (Quantity Stepper + Add CTA) */}
        <div className="shrink-0 p-4 bg-white border-t border-cream-border/80 flex items-center gap-3">
          {/* Quantity Stepper */}
          <div className="flex items-center justify-between bg-cream-100 rounded-full px-2 py-1.5 border border-cream-border min-w-[105px]">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-charcoal-900 shadow-soft active:scale-90 transition-transform"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-bold text-sm text-charcoal-900 px-2">{quantity}</span>
            <button
              onClick={() => setQuantity(quantity + 1)}
              className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-charcoal-900 shadow-soft active:scale-90 transition-transform"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Add to Cart CTA */}
          <button
            onClick={handleAddToCart}
            className="flex-1 py-3 px-5 rounded-full bg-terracotta-500 hover:bg-terracotta-600 text-white font-bold text-sm shadow-glow-terracotta flex items-center justify-between active:scale-[0.98] transition-all"
          >
            <span>Add to Cart</span>
            <span>₹{calculatedTotal}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
