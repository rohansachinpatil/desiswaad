"use client";

import React, { useState, useEffect } from "react";
import { Volume2, VolumeX, Bell, Check, Clock, CheckCircle } from "lucide-react";
import { playOrderAlertChime, playWaiterCallChime } from "@/lib/sound";

export const AdminHeader: React.FC = () => {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications?status=PENDING");
      const data = await res.json();
      if (data.notifications) {
        setNotifications(data.notifications);
      }
    } catch {}
  };

  useEffect(() => {
    fetchNotifications();

    // Listen to live SSE notifications and play sound chime
    const eventSource = new EventSource("/api/realtime");

    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === "ORDER_CREATED") {
          if (soundEnabled) playOrderAlertChime();
          fetchNotifications();
        } else if (parsed.type === "WAITER_CALLED" || parsed.type === "BILL_REQUESTED") {
          if (soundEnabled) playWaiterCallChime();
          fetchNotifications();
        }
      } catch {}
    };

    return () => {
      eventSource.close();
    };
  }, [soundEnabled]);

  const handleAcknowledge = async (notifId: string) => {
    try {
      await fetch(`/api/notifications/${notifId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACKNOWLEDGED" }),
      });
      setNotifications((prev) => prev.filter((n) => n.id !== notifId));
    } catch {}
  };

  return (
    <header className="h-16 bg-white border-b border-cream-border px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      <div className="flex items-center gap-3">
        <h2 className="font-serif font-bold text-lg text-forest-900">
          Desi Swaad Management
        </h2>
        <span className="text-xs text-muted font-medium hidden sm:inline">
          • Kulkarni Baug, Nashik
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Clock */}
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream-50 border border-cream-border text-xs text-charcoal-900 font-mono font-medium">
          <Clock className="w-3.5 h-3.5 text-muted" />
          <span>{currentTime || "12:00:00"}</span>
        </div>

        {/* Audio Alert Toggle */}
        <button
          onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (next) playOrderAlertChime();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
            soundEnabled
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-gray-100 text-gray-500 border-gray-200"
          }`}
          title={soundEnabled ? "Order chime enabled" : "Muted"}
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Audio Alert ON</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5 text-gray-400" />
              <span className="hidden sm:inline">Alert Muted</span>
            </>
          )}
        </button>

        {/* Notification Bell Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative p-2 rounded-full bg-cream-50 border border-cream-border text-forest-900 hover:bg-cream-100 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4 text-terracotta-500" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-terracotta-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                {notifications.length}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-3xl shadow-float border border-cream-border p-3 z-50 animate-fade-in space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-cream-border px-2">
                <span className="font-bold text-xs text-forest-900">
                  Live Requests ({notifications.length})
                </span>
                <button
                  onClick={fetchNotifications}
                  className="text-[10px] text-terracotta-500 hover:underline font-semibold"
                >
                  Refresh
                </button>
              </div>

              <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1.5">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-2xl bg-cream-50 border border-cream-border/80 flex items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-bold text-xs text-forest-900 block">
                          {n.table?.displayName || `Table ${n.tableNumber}`}
                        </span>
                        <span className="text-[11px] text-muted block leading-tight">
                          {n.message}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAcknowledge(n.id)}
                        className="px-2.5 py-1 rounded-full bg-forest-900 hover:bg-forest-800 text-cream-50 text-[10px] font-bold shrink-0 transition-colors"
                      >
                        OK
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-center text-muted py-4">
                    No pending waiter or bill requests.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
