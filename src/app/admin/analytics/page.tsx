"use client";

import React, { useEffect, useState } from "react";
import {
  TrendingUp,
  BarChart3,
  Utensils,
  Layers,
  AlertOctagon,
  Percent,
  Clock,
  CheckCircle,
} from "lucide-react";

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((res) => res.json())
      .then((d) => setData(d))
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-3xl border border-cream-border shadow-xs">
        <h1 className="font-serif text-2xl font-bold text-forest-900">
          Restaurant Analytics
        </h1>
        <p className="text-xs text-muted">
          Operational metrics and dish performance for Desi Swaad, Nashik.
        </p>
      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-cream-border shadow-xs">
          <span className="text-xs font-bold text-muted uppercase">Today's Sales</span>
          <div className="text-2xl font-serif font-bold text-forest-900 mt-2">
            ₹{data ? Number(data.todayRevenue).toFixed(0) : "0"}
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold block mt-1">
            {data?.totalOrders || 0} total orders
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-cream-border shadow-xs">
          <span className="text-xs font-bold text-muted uppercase">Average Order Value</span>
          <div className="text-2xl font-serif font-bold text-forest-900 mt-2">
            ₹{data?.averageOrderValue || 0}
          </div>
          <span className="text-[11px] text-muted block mt-1">Per table order</span>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-cream-border shadow-xs">
          <span className="text-xs font-bold text-muted uppercase">Table Utilization</span>
          <div className="text-2xl font-serif font-bold text-terracotta-500 mt-2">
            {data?.tableUtilization || 0}%
          </div>
          <span className="text-[11px] text-muted block mt-1">
            {data?.activeTables || 0} of {data?.totalTables || 15} tables active
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-cream-border shadow-xs">
          <span className="text-xs font-bold text-muted uppercase">Sold Out Dishes</span>
          <div className="text-2xl font-serif font-bold text-charcoal-900 mt-2">
            {data?.unavailableItems || 0}
          </div>
          <span className="text-[11px] text-muted block mt-1">Marked unavailable</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Most Ordered Dishes */}
        <div className="p-6 rounded-3xl bg-white border border-cream-border shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Utensils className="w-5 h-5 text-terracotta-500" />
            <h3 className="font-serif text-lg font-bold text-forest-900">
              Top Ordered Food
            </h3>
          </div>

          <div className="space-y-3">
            {data?.topDishes?.map((dish: any, idx: number) => (
              <div
                key={dish.name}
                className="p-3 rounded-2xl bg-cream-50 border border-cream-border/70 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 font-mono font-bold text-muted">#{idx + 1}</span>
                  <div>
                    <span className="font-bold text-forest-900 block">{dish.name}</span>
                    <span className="text-[10px] text-muted">{dish.category}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-bold text-forest-900 block">
                    {dish.count} ordered
                  </span>
                  <span className="text-[10px] text-muted font-mono">
                    ₹{dish.revenue.toFixed(0)}
                  </span>
                </div>
              </div>
            ))}
            {(!data?.topDishes || data.topDishes.length === 0) && (
              <p className="text-xs text-muted text-center py-6">No order data yet.</p>
            )}
          </div>
        </div>

        {/* Most Popular Categories */}
        <div className="p-6 rounded-3xl bg-white border border-cream-border shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-mustard-600" />
            <h3 className="font-serif text-lg font-bold text-forest-900">
              Popular Categories
            </h3>
          </div>

          <div className="space-y-3">
            {data?.topCategories?.map((cat: any, idx: number) => (
              <div
                key={cat.name}
                className="p-3 rounded-2xl bg-cream-50 border border-cream-border/70 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-5 font-mono font-bold text-muted">#{idx + 1}</span>
                  <span className="font-bold text-forest-900">{cat.name}</span>
                </div>
                <span className="font-bold text-forest-900 bg-white px-2.5 py-1 rounded-xl border border-cream-border">
                  {cat.count} items
                </span>
              </div>
            ))}
            {(!data?.topCategories || data.topCategories.length === 0) && (
              <p className="text-xs text-muted text-center py-6">No category data yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
