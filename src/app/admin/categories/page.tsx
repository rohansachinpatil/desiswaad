"use client";

import React, { useEffect, useState } from "react";
import { Plus, MoveUp, MoveDown, Layers, Check } from "lucide-react";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("🍽️");
  const [loading, setLoading] = useState(true);

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      if (data.categories) {
        setCategories(data.categories);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName, icon: newCatIcon }),
      });
      if (res.ok) {
        setNewCatName("");
        fetchCategories();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const updated = [...categories];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= updated.length) return;

    const temp = updated[index];
    updated[index] = updated[targetIdx];
    updated[targetIdx] = temp;
    setCategories(updated);

    try {
      await fetch("/api/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: updated.map((c) => c.id) }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-white p-5 rounded-3xl border border-cream-border shadow-xs">
        <h1 className="font-serif text-2xl font-bold text-forest-900">Category Management</h1>
        <p className="text-xs text-muted mt-0.5">
          Organize menu categories and adjust their display sequence on the customer app.
        </p>
      </div>

      {/* Create Category Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white p-4 rounded-3xl border border-cream-border shadow-xs flex items-center gap-3"
      >
        <input
          type="text"
          value={newCatIcon}
          onChange={(e) => setNewCatIcon(e.target.value)}
          className="w-12 p-2 rounded-2xl border text-center text-base"
          title="Emoji Icon"
        />
        <input
          type="text"
          required
          value={newCatName}
          onChange={(e) => setNewCatName(e.target.value)}
          placeholder="New Category Name (e.g. Desserts, Starters...)"
          className="flex-1 p-2.5 rounded-2xl border text-xs focus:outline-none focus:border-forest-900"
        />
        <button
          type="submit"
          className="px-4 py-2.5 rounded-2xl bg-forest-900 hover:bg-forest-800 text-cream-50 font-bold text-xs shadow-soft transition-colors flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </form>

      {/* List */}
      <div className="bg-white rounded-3xl border border-cream-border p-5 shadow-xs space-y-2">
        {categories.map((cat, idx) => (
          <div
            key={cat.id}
            className="p-3 rounded-2xl bg-cream-50 border border-cream-border/70 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <span className="w-6 text-xs font-mono font-bold text-muted">
                #{idx + 1}
              </span>
              <span className="text-lg">{cat.icon}</span>
              <div>
                <span className="font-bold text-sm text-forest-900 block">{cat.name}</span>
                <span className="text-[10px] text-muted">
                  {cat._count?.menuItems || 0} items
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                disabled={idx === 0}
                onClick={() => handleMove(idx, "up")}
                className="p-1.5 rounded-xl border bg-white hover:bg-cream-100 disabled:opacity-30"
                title="Move up"
              >
                <MoveUp className="w-3.5 h-3.5" />
              </button>
              <button
                disabled={idx === categories.length - 1}
                onClick={() => handleMove(idx, "down")}
                className="p-1.5 rounded-xl border bg-white hover:bg-cream-100 disabled:opacity-30"
                title="Move down"
              >
                <MoveDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
