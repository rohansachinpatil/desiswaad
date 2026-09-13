"use client";

import React, { useEffect, useState } from "react";
import { Plus, Search, Edit2, Trash2, Check, X, Sparkles, Flame, Upload, Image as ImageIcon } from "lucide-react";

export default function AdminMenuPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState("all");
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [editingModalItem, setEditingModalItem] = useState<any | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // New item state
  const [newItem, setNewItem] = useState({
    name: "",
    description: "",
    price: "",
    categoryId: "",
    imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
    isVegetarian: true,
    isBestseller: false,
    isSpicy: false,
    spiceLevel: 1,
  });

  const fetchMenu = async () => {
    try {
      const res = await fetch("/api/menu");
      const data = await res.json();
      if (data.categories) {
        setCategories(data.categories);
        const flattened: any[] = [];
        data.categories.forEach((cat: any) => {
          cat.menuItems?.forEach((item: any) => {
            flattened.push({
              ...item,
              categoryName: cat.name,
              categorySlug: cat.slug,
              categoryId: cat.id,
            });
          });
        });
        setItems(flattened);
        if (data.categories.length > 0 && !newItem.categoryId) {
          setNewItem((prev) => ({ ...prev, categoryId: data.categories[0].id }));
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleToggleAvailability = async (item: any) => {
    const updatedStatus = !item.isAvailable;
    try {
      const res = await fetch(`/api/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: updatedStatus }),
      });
      if (res.ok) {
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, isAvailable: updatedStatus } : i))
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSavePrice = async (itemId: string, newPrice: number) => {
    if (isNaN(newPrice) || newPrice < 0) return;
    try {
      const res = await fetch(`/api/menu/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price: newPrice }),
      });
      if (res.ok) {
        fetchMenu();
        setEditingItem(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm("Are you sure you want to delete this menu item?")) return;
    try {
      const res = await fetch(`/api/menu/${itemId}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== itemId));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newItem),
      });
      if (res.ok) {
        setIsCreateOpen(false);
        setNewItem({
          name: "",
          description: "",
          price: "",
          categoryId: categories[0]?.id || "",
          imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
          isVegetarian: true,
          isBestseller: false,
          isSpicy: false,
          spiceLevel: 1,
        });
        fetchMenu();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModalItem) return;
    try {
      const res = await fetch(`/api/menu/${editingModalItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editingModalItem.name,
          price: Number(editingModalItem.price),
          categoryId: editingModalItem.categoryId,
          description: editingModalItem.description,
          imageUrl: editingModalItem.imageUrl,
          isVegetarian: editingModalItem.isVegetarian,
          isBestseller: editingModalItem.isBestseller,
          isSpicy: editingModalItem.isSpicy,
        }),
      });
      if (res.ok) {
        setEditingModalItem(null);
        fetchMenu();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEditing = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setUploadingImage(true);
    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.imageUrl) {
        if (isEditing && editingModalItem) {
          setEditingModalItem((prev: any) => ({ ...prev, imageUrl: data.imageUrl }));
        } else {
          setNewItem((prev) => ({ ...prev, imageUrl: data.imageUrl }));
        }
      }
    } catch (err) {
      console.error("Image upload failed", err);
    } finally {
      setUploadingImage(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesCat = selectedCat === "all" || item.categorySlug === selectedCat;
    const matchesSearch =
      searchQuery === "" ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-cream-border shadow-xs">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest-900">Menu Catalog</h1>
          <p className="text-xs text-muted">
            Manage dishes, prices, descriptions, and toggle item availability in real time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes..."
              className="pl-9 pr-4 py-2 text-xs bg-cream-50 border border-cream-border rounded-2xl focus:outline-none"
            />
          </div>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shadow-soft transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          onClick={() => setSelectedCat("all")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
            selectedCat === "all"
              ? "bg-forest-900 text-cream-50"
              : "bg-white text-charcoal-900 border border-cream-border hover:bg-cream-50"
          }`}
        >
          All Items ({items.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCat(cat.slug)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              selectedCat === cat.slug
                ? "bg-forest-900 text-cream-50"
                : "bg-white text-charcoal-900 border border-cream-border hover:bg-cream-50"
            }`}
          >
            {cat.icon} {cat.name}
          </button>
        ))}
      </div>

      {/* Menu Table */}
      <div className="bg-white rounded-3xl border border-cream-border p-5 shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-cream-border text-muted uppercase text-[10px] tracking-wider">
              <th className="pb-3 font-semibold">Dish</th>
              <th className="pb-3 font-semibold">Category</th>
              <th className="pb-3 font-semibold">Price</th>
              <th className="pb-3 font-semibold">Badges</th>
              <th className="pb-3 font-semibold">In Stock</th>
              <th className="pb-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-border/60">
            {filteredItems.map((item) => (
              <tr key={item.id} className="hover:bg-cream-50/50 transition-colors">
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 bg-cream-200"
                    />
                    <div>
                      <span className="font-bold text-forest-900 text-sm block">
                        {item.name}
                      </span>
                      <span className="text-[11px] text-muted line-clamp-1 max-w-xs">
                        {item.description}
                      </span>
                    </div>
                  </div>
                </td>

                <td className="py-3 font-semibold text-charcoal-900">
                  {item.categoryName}
                </td>

                <td className="py-3 font-extrabold text-forest-900">
                  {editingItem?.id === item.id ? (
                    <div className="flex items-center gap-1">
                      <span>₹</span>
                      <input
                        type="number"
                        defaultValue={item.price}
                        id={`price-${item.id}`}
                        className="w-20 p-1 border rounded-lg text-xs"
                      />
                      <button
                        onClick={() => {
                          const val = (document.getElementById(`price-${item.id}`) as HTMLInputElement)?.value;
                          handleSavePrice(item.id, Number(val));
                        }}
                        className="p-1 text-emerald-600 font-bold"
                      >
                        ✓
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span>₹{item.price}</span>
                      <button
                        onClick={() => setEditingItem(item)}
                        className="text-muted hover:text-charcoal-900 p-0.5"
                        title="Quick edit price"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </td>

                <td className="py-3">
                  <div className="flex items-center gap-1">
                    {item.isBestseller && (
                      <span className="px-2 py-0.5 rounded-md bg-forest-900 text-mustard-400 text-[10px] font-bold">
                        Bestseller
                      </span>
                    )}
                    {item.isSpicy && (
                      <span className="px-2 py-0.5 rounded-md bg-terracotta-50 text-terracotta-700 text-[10px] font-bold">
                        Spicy
                      </span>
                    )}
                  </div>
                </td>

                <td className="py-3">
                  <button
                    onClick={() => handleToggleAvailability(item)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors ${
                      item.isAvailable
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-red-50 text-red-600 border border-red-200"
                    }`}
                  >
                    {item.isAvailable ? "Available" : "Sold Out"}
                  </button>
                </td>

                <td className="py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => setEditingModalItem({ ...item })}
                      className="p-1.5 text-muted hover:text-forest-900 rounded-lg hover:bg-cream-100 transition-colors"
                      title="Edit dish details"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="p-1.5 text-muted hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                      title="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: Create Item */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-float border border-cream-border space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-cream-border pb-3">
              <h3 className="font-serif text-xl font-bold text-forest-900">
                Add New Menu Item
              </h3>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 text-muted hover:text-charcoal-900"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-forest-900">Dish Name</label>
                <input
                  type="text"
                  required
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  placeholder="e.g. Tandoor Paneer Pizza"
                  className="w-full p-2.5 rounded-xl border text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-forest-900">Category</label>
                  <select
                    value={newItem.categoryId}
                    onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })}
                    className="w-full p-2.5 rounded-xl border text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-forest-900">Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={newItem.price}
                    onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                    placeholder="219"
                    className="w-full p-2.5 rounded-xl border text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-forest-900">Description</label>
                <textarea
                  rows={2}
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  placeholder="Appetizing description of ingredients and preparation..."
                  className="w-full p-2.5 rounded-xl border text-xs"
                />
              </div>

              {/* Photo & Storage Upload */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-forest-900 block">Photo (Supabase Storage or URL)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={newItem.imageUrl}
                    onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value })}
                    className="flex-1 p-2 rounded-xl border text-xs"
                    placeholder="https://..."
                  />
                  <label className="cursor-pointer px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-forest-900 text-xs font-bold flex items-center gap-1 shrink-0 border border-cream-border">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? "Uploading..." : "Upload File"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={(e) => handleImageFileUpload(e, false)}
                    />
                  </label>
                </div>
                {newItem.imageUrl && (
                  <img
                    src={newItem.imageUrl}
                    alt="Preview"
                    className="w-16 h-16 rounded-xl object-cover border border-cream-border"
                  />
                )}
              </div>

              <div className="flex items-center gap-4 pt-1 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newItem.isVegetarian}
                    onChange={(e) => setNewItem({ ...newItem, isVegetarian: e.target.checked })}
                  />
                  <span>Vegetarian</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newItem.isBestseller}
                    onChange={(e) => setNewItem({ ...newItem, isBestseller: e.target.checked })}
                  />
                  <span>Bestseller</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newItem.isSpicy}
                    onChange={(e) => setNewItem({ ...newItem, isSpicy: e.target.checked })}
                  />
                  <span>Spicy</span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-muted hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingImage}
                  className="px-5 py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shadow-soft"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Item */}
      {editingModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-float border border-cream-border space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-cream-border pb-3">
              <h3 className="font-serif text-xl font-bold text-forest-900">
                Edit Dish: {editingModalItem.name}
              </h3>
              <button
                onClick={() => setEditingModalItem(null)}
                className="p-1 text-muted hover:text-charcoal-900"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateItem} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-forest-900">Dish Name</label>
                <input
                  type="text"
                  required
                  value={editingModalItem.name}
                  onChange={(e) => setEditingModalItem({ ...editingModalItem, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl border text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-forest-900">Category</label>
                  <select
                    value={editingModalItem.categoryId}
                    onChange={(e) => setEditingModalItem({ ...editingModalItem, categoryId: e.target.value })}
                    className="w-full p-2.5 rounded-xl border text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-forest-900">Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={editingModalItem.price}
                    onChange={(e) => setEditingModalItem({ ...editingModalItem, price: e.target.value })}
                    className="w-full p-2.5 rounded-xl border text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-forest-900">Description</label>
                <textarea
                  rows={2}
                  value={editingModalItem.description}
                  onChange={(e) => setEditingModalItem({ ...editingModalItem, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border text-xs"
                />
              </div>

              {/* Photo & Storage Upload */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-forest-900 block">Photo (Supabase Storage or URL)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={editingModalItem.imageUrl}
                    onChange={(e) => setEditingModalItem({ ...editingModalItem, imageUrl: e.target.value })}
                    className="flex-1 p-2 rounded-xl border text-xs"
                  />
                  <label className="cursor-pointer px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-forest-900 text-xs font-bold flex items-center gap-1 shrink-0 border border-cream-border">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? "Uploading..." : "Upload File"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={(e) => handleImageFileUpload(e, true)}
                    />
                  </label>
                </div>
                {editingModalItem.imageUrl && (
                  <img
                    src={editingModalItem.imageUrl}
                    alt="Preview"
                    className="w-16 h-16 rounded-xl object-cover border border-cream-border"
                  />
                )}
              </div>

              <div className="flex items-center gap-4 pt-1 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingModalItem.isVegetarian}
                    onChange={(e) => setEditingModalItem({ ...editingModalItem, isVegetarian: e.target.checked })}
                  />
                  <span>Vegetarian</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingModalItem.isBestseller}
                    onChange={(e) => setEditingModalItem({ ...editingModalItem, isBestseller: e.target.checked })}
                  />
                  <span>Bestseller</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingModalItem.isSpicy}
                    onChange={(e) => setEditingModalItem({ ...editingModalItem, isSpicy: e.target.checked })}
                  />
                  <span>Spicy</span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingModalItem(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-muted hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingImage}
                  className="px-5 py-2 rounded-xl bg-forest-900 hover:bg-forest-800 text-cream-50 text-xs font-bold shadow-soft"
                >
                  Update Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
