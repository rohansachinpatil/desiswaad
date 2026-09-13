"use client";

import React, { useEffect, useState } from "react";
import { Settings, Save, CheckCircle2, AlertCircle } from "lucide-react";

export default function AdminSettingsPage() {
  const [restaurant, setRestaurant] = useState<any>({
    name: "DESI SWAAD",
    tagline: "The Eatery",
    address: "Kulkarni Baug, Nashik, Maharashtra",
    phone: "+91 98765 43210",
    currency: "₹",
    taxRate: 5.0,
    serviceChargeRate: 0.0,
    enableAudioAlerts: true,
  });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/restaurant")
      .then((res) => res.json())
      .then((d) => {
        if (d.restaurant) setRestaurant(d.restaurant);
      })
      .catch((e) => console.error(e));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const res = await fetch("/api/restaurant", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(restaurant),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError("Failed to update settings.");
      }
    } catch {
      setError("Network error while updating settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white p-5 rounded-3xl border border-cream-border shadow-xs">
        <h1 className="font-serif text-2xl font-bold text-forest-900">
          Restaurant Settings
        </h1>
        <p className="text-xs text-muted">
          Configure live tax calculation rates, restaurant metadata, and system preferences.
        </p>
      </div>

      {success && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Settings saved and applied successfully across all customer orders!</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white p-6 rounded-3xl border border-cream-border shadow-xs space-y-4"
      >
        {/* Tax Configuration */}
        <div className="border-b border-cream-border/80 pb-4 space-y-3">
          <h3 className="font-bold text-sm text-forest-900">Billing & Tax Rates</h3>
          <p className="text-xs text-muted">
            These percentages are dynamically applied to every customer cart and receipt.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-forest-900">GST / Tax Rate (%)</label>
              <input
                type="number"
                step="0.1"
                required
                value={restaurant.taxRate}
                onChange={(e) => setRestaurant({ ...restaurant, taxRate: e.target.value })}
                className="w-full p-2.5 rounded-2xl border text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-forest-900">
                Service Charge (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={restaurant.serviceChargeRate}
                onChange={(e) =>
                  setRestaurant({ ...restaurant, serviceChargeRate: e.target.value })
                }
                className="w-full p-2.5 rounded-2xl border text-xs"
              />
            </div>
          </div>
        </div>

        {/* Restaurant Identity */}
        <div className="space-y-3 pt-2">
          <h3 className="font-bold text-sm text-forest-900">Restaurant Details</h3>

          <div className="space-y-1">
            <label className="text-xs font-bold text-forest-900">Restaurant Name</label>
            <input
              type="text"
              required
              value={restaurant.name}
              onChange={(e) => setRestaurant({ ...restaurant, name: e.target.value })}
              className="w-full p-2.5 rounded-2xl border text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-forest-900">Tagline</label>
            <input
              type="text"
              value={restaurant.tagline}
              onChange={(e) => setRestaurant({ ...restaurant, tagline: e.target.value })}
              className="w-full p-2.5 rounded-2xl border text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-forest-900">Address Location</label>
            <input
              type="text"
              value={restaurant.address}
              onChange={(e) => setRestaurant({ ...restaurant, address: e.target.value })}
              className="w-full p-2.5 rounded-2xl border text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-forest-900">Phone</label>
            <input
              type="text"
              value={restaurant.phone}
              onChange={(e) => setRestaurant({ ...restaurant, phone: e.target.value })}
              className="w-full p-2.5 rounded-2xl border text-xs"
            />
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 text-white font-bold text-xs shadow-soft transition-colors active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save Settings"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
