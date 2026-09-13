"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/customer/Header";
import { HeroCard } from "@/components/customer/HeroCard";
import { CategoryBar, CategoryItem } from "@/components/customer/CategoryBar";
import { MenuItemCard, MenuItemData } from "@/components/customer/MenuItemCard";
import { ItemCustomizerModal } from "@/components/customer/ItemCustomizerModal";
import { useCart } from "@/context/CartContext";
import { Search, SlidersHorizontal, Sparkles, Utensils } from "lucide-react";

function MenuContent() {
  const searchParams = useSearchParams();
  const { setTableSession, tableSession } = useCart();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemData[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeItem, setActiveItem] = useState<MenuItemData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check URL table parameter if user navigated directly to /menu?table=T12
  const tableParam = searchParams.get("table");
  const tokenParam = searchParams.get("token");

  useEffect(() => {
    if (tableParam || tokenParam) {
      const q = tableParam ? `table=${tableParam}` : `token=${tokenParam}`;
      fetch(`/api/tables/validate?${q}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.valid) {
            setTableSession({
              tableId: d.table.id,
              tableNumber: d.table.tableNumber,
              displayName: d.table.displayName,
              sessionId: d.session.id,
              sessionCode: d.session.sessionCode,
              qrToken: d.table.qrToken,
            });
          }
        })
        .catch(() => {});
    }
  }, [tableParam, tokenParam]);

  // Load menu categories and items from API
  useEffect(() => {
    async function loadMenu() {
      try {
        const res = await fetch("/api/menu");
        const data = await res.json();
        if (data.categories) {
          setCategories(
            data.categories.map((c: any) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              icon: c.icon,
            }))
          );

          // Flatten items
          const items: MenuItemData[] = [];
          data.categories.forEach((cat: any) => {
            cat.menuItems?.forEach((item: any) => {
              items.push({
                ...item,
                categorySlug: cat.slug,
                categoryName: cat.name,
              });
            });
          });
          setMenuItems(items);
        }
      } catch (err) {
        console.error("Failed to load menu", err);
      } finally {
        setLoading(false);
      }
    }
    loadMenu();

    const eventSource = new EventSource("/api/realtime");
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === "MENU_UPDATED") {
          loadMenu();
        }
      } catch {}
    };

    return () => {
      eventSource.close();
    };
  }, []);

  // Filter items by category & search query
  const filteredItems = useMemo(() => {
    return menuItems.filter((item: any) => {
      const matchesCategory =
        selectedCategory === "all" || item.categorySlug === selectedCategory;
      const matchesQuery =
        searchQuery === "" ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  // Bestsellers / Popular items for top section
  const popularItems = useMemo(() => {
    return menuItems.filter((item) => item.isBestseller).slice(0, 6);
  }, [menuItems]);

  const handleSelectItem = (item: MenuItemData) => {
    setActiveItem(item);
    setIsModalOpen(true);
  };

  const handleExploreClick = () => {
    const el = document.getElementById("menu-catalog");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col">
      {/* Top Sticky Header */}
      <Header />

      <main className="max-w-md mx-auto w-full px-4 py-3 space-y-5">
        {/* Search Bar (Matching Reference Screen 2) */}
        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pizza, noodles, sandwich..."
              className="w-full pl-11 pr-4 py-3 rounded-full bg-cream-50 border border-cream-border focus:border-forest-900 focus:outline-none text-xs text-charcoal-900 placeholder:text-muted/70 shadow-soft transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-charcoal-900 font-bold px-1.5"
              >
                ✕
              </button>
            )}
          </div>

          <button
            onClick={() => setSelectedCategory("all")}
            className="w-11 h-11 rounded-full bg-terracotta-500 text-white flex items-center justify-center shadow-soft active:scale-95 transition-transform"
            aria-label="Filter"
            title="Reset filters"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Hero Section Card (Only shown if not searching) */}
        {!searchQuery && (
          <HeroCard
            tableName={tableSession?.displayName || "Table 12"}
            onExploreClick={handleExploreClick}
          />
        )}

        {/* Category Horizontal Navigation Chips */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-serif text-lg font-bold text-forest-900">Categories</h3>
            <span className="text-[11px] text-muted font-medium">
              {categories.length} available
            </span>
          </div>
          <CategoryBar
            categories={categories}
            selectedSlug={selectedCategory}
            onSelect={(slug) => setSelectedCategory(slug)}
          />
        </div>

        {/* Popular Food Horizontal Section (Only if selected category is "all" and no search) */}
        {selectedCategory === "all" && !searchQuery && popularItems.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-mustard-500" />
                <h3 className="font-serif text-lg font-bold text-forest-900">Popular Today</h3>
              </div>
              <span className="text-xs font-bold text-terracotta-500">Chef's Picks</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {popularItems.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  onSelect={handleSelectItem}
                />
              ))}
            </div>
          </div>
        )}

        {/* Full Menu Grid */}
        <div id="menu-catalog" className="space-y-3 pt-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-serif text-lg font-bold text-forest-900 capitalize">
              {selectedCategory === "all" ? "All Dishes" : selectedCategory.replace("-", " ")}
            </h3>
            <span className="text-xs text-muted font-semibold">
              {filteredItems.length} {filteredItems.length === 1 ? "dish" : "dishes"}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-56 rounded-3xl bg-cream-50 animate-pulse border border-cream-border" />
              ))}
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {filteredItems.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  onSelect={handleSelectItem}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 px-4 rounded-3xl bg-cream-50 border border-cream-border">
              <Utensils className="w-10 h-10 text-muted/50 mx-auto mb-2" />
              <h4 className="font-bold text-sm text-charcoal-900">No dishes found</h4>
              <p className="text-xs text-muted mt-1">
                Try searching for something else or view another category.
              </p>
              <button
                onClick={() => {
                  setSelectedCategory("all");
                  setSearchQuery("");
                }}
                className="mt-3 px-4 py-2 rounded-full bg-forest-900 text-cream-50 text-xs font-bold"
              >
                Reset Search
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Item Detail / Customization Modal */}
      <ItemCustomizerModal
        item={activeItem}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setActiveItem(null);
        }}
      />
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream-100 flex items-center justify-center">Loading menu...</div>}>
      <MenuContent />
    </Suspense>
  );
}
