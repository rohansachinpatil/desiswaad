"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Grid, Clock, CheckCircle2, Receipt, XCircle, RefreshCw, Plus } from "lucide-react";

export default function AdminTablesPage() {
  const [tables, setTables] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<any | null>(null);
  const [tableDetails, setTableDetails] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("UPI");

  const fetchTables = async () => {
    try {
      const res = await fetch("/api/tables");
      const data = await res.json();
      if (data.tables) {
        setTables(data.tables);
        if (!selectedTable && data.tables.length > 0) {
          handleSelectTable(data.tables[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTable = async (table: any) => {
    setSelectedTable(table);
    try {
      const res = await fetch(`/api/tables/${table.id}`);
      const data = await res.json();
      if (data.table) {
        setTableDetails(data.table);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCloseTable = async (tableId: string) => {
    if (!confirm("Close this table session and mark table as Available?")) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/tables/${tableId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CLOSE_TABLE" }),
      });
      if (res.ok) {
        await fetchTables();
        if (selectedTable?.id === tableId) {
          handleSelectTable({ ...selectedTable, status: "AVAILABLE", activeSession: null });
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSettleAndClose = async (method: string) => {
    if (!tableDetails?.sessions?.[0]) return;
    setActionLoading(true);
    try {
      const activeSess = tableDetails.sessions[0];
      const billRes = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: activeSess.id }),
      });
      const billData = await billRes.json();
      if (billData.bill) {
        await fetch(`/api/bills/${billData.bill.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "PAID",
            paymentMethod: method,
            closeTable: true,
          }),
        });
      } else {
        await fetch(`/api/tables/${selectedTable.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "CLOSE_TABLE" }),
        });
      }
      setBillModalOpen(false);
      await fetchTables();
      if (selectedTable) {
        handleSelectTable({ ...selectedTable, status: "AVAILABLE", activeSession: null });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();

    const eventSource = new EventSource("/api/realtime");
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (["TABLE_UPDATED", "ORDER_CREATED", "BILL_REQUESTED"].includes(parsed.type)) {
          fetchTables();
        }
      } catch {}
    };

    return () => eventSource.close();
  }, []);

  const activeCount = tables.filter((t) => t.status === "ACTIVE").length;
  const availableCount = tables.filter((t) => t.status === "AVAILABLE").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-cream-border shadow-xs">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest-900">Table Management</h1>
          <p className="text-xs text-muted">
            Monitor active dining sessions, running customer orders, and table bill closures.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {activeCount} Active
            </span>
            <span className="flex items-center gap-1 font-bold text-muted bg-gray-50 px-2.5 py-1 rounded-xl border border-gray-200">
              {availableCount} Available
            </span>
          </div>

          <button
            onClick={fetchTables}
            className="p-2 rounded-2xl bg-cream-50 border border-cream-border text-forest-900 hover:bg-cream-100"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table Grid (2 columns on left) */}
        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
          {tables.map((table) => {
            const isActive = table.status === "ACTIVE";
            const isSelected = selectedTable?.id === table.id;

            return (
              <div
                key={table.id}
                onClick={() => handleSelectTable(table)}
                className={`p-4 rounded-3xl border cursor-pointer transition-all flex flex-col justify-between h-36 ${
                  isSelected
                    ? "ring-2 ring-forest-900 bg-white shadow-soft"
                    : "bg-white hover:border-forest-900/40"
                } ${isActive ? "border-terracotta-500/60" : "border-cream-border"}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-serif font-bold text-lg text-forest-900">
                    {table.displayName}
                  </span>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isActive ? "bg-terracotta-500 animate-pulse" : "bg-emerald-400"
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      isActive
                        ? "bg-terracotta-50 text-terracotta-700 border border-terracotta-200"
                        : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    }`}
                  >
                    {table.status}
                  </span>

                  {table.activeSession ? (
                    <div className="text-[11px] text-forest-900 font-extrabold">
                      ₹{table.activeSession.totalAmount.toFixed(0)}
                      <span className="text-[10px] text-muted font-normal ml-1">
                        ({table.activeSession.ordersCount} orders)
                      </span>
                    </div>
                  ) : (
                    <span className="text-[10px] text-muted block">Seats {table.capacity}</span>
                  )}
                </div>

                <div className="text-[10px] text-muted font-mono truncate">
                  {table.tableNumber}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Table Drawer Detail */}
        <div className="bg-white rounded-3xl border border-cream-border p-5 shadow-xs space-y-4">
          {selectedTable ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-cream-border pb-3">
                <div>
                  <h3 className="font-serif text-xl font-bold text-forest-900">
                    {selectedTable.displayName}
                  </h3>
                  <span className="text-xs text-muted">Capacity: {selectedTable.capacity} guests</span>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                    selectedTable.status === "ACTIVE"
                      ? "bg-terracotta-500 text-white"
                      : "bg-emerald-600 text-white"
                  }`}
                >
                  {selectedTable.status}
                </span>
              </div>

              {/* Session Details */}
              {tableDetails?.sessions?.[0]?.status === "ACTIVE" ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-cream-50 border border-cream-border space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted">Session Code:</span>
                      <span className="font-mono font-bold text-forest-900">
                        {tableDetails.sessions[0].sessionCode}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Started At:</span>
                      <span className="font-semibold text-charcoal-900">
                        {new Date(tableDetails.sessions[0].startTime).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Orders Under this Table Session */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-forest-900 uppercase tracking-wider">
                      Orders in Session ({tableDetails.sessions[0].orders?.length || 0})
                    </h4>

                    <div className="max-h-56 overflow-y-auto custom-scrollbar space-y-2">
                      {tableDetails.sessions[0].orders?.map((ord: any) => (
                        <div
                          key={ord.id}
                          className="p-3 rounded-2xl bg-cream-50 border border-cream-border text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-bold text-forest-900">
                            <span>#{ord.orderNumber}</span>
                            <span className="text-terracotta-500">₹{ord.total.toFixed(2)}</span>
                          </div>
                          <div className="text-[11px] text-muted">
                            {ord.items?.map((i: any) => `${i.quantity}× ${i.menuItem?.name}`).join(", ")}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Running Total & Actions */}
                  <div className="border-t border-cream-border pt-3 space-y-3">
                    <div className="flex items-center justify-between font-serif font-bold text-base text-forest-900">
                      <span>Table Running Bill</span>
                      <span className="text-terracotta-500 text-lg">
                        ₹
                        {tableDetails.sessions[0].orders
                          ?.reduce((acc: number, o: any) => acc + o.total, 0)
                          .toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <button
                        onClick={() => setBillModalOpen(true)}
                        disabled={actionLoading}
                        className="w-full py-3 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 text-white font-bold text-xs shadow-soft transition-colors flex items-center justify-center gap-2"
                      >
                        <Receipt className="w-4 h-4" />
                        <span>View Bill & Settle Payment</span>
                      </button>

                      <button
                        onClick={() => handleCloseTable(selectedTable.id)}
                        disabled={actionLoading}
                        className="w-full py-2.5 rounded-2xl bg-forest-900 hover:bg-forest-800 text-cream-50 font-bold text-xs shadow-soft transition-colors flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 className="w-4 h-4 text-mustard-500" />
                        <span>Fast Close Table (Reset to Available)</span>
                      </button>

                      <Link
                        href={`/menu?table=${selectedTable.tableNumber}`}
                        target="_blank"
                        className="w-full py-2.5 rounded-2xl bg-cream-50 hover:bg-white text-forest-900 font-bold text-xs border border-cream-border flex items-center justify-center transition-colors text-center"
                      >
                        Open Table Menu View ↗
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-muted space-y-3">
                  <Grid className="w-8 h-8 mx-auto text-muted/50" />
                  <p className="text-xs">No active customer session for this table.</p>
                  <Link
                    href={`/menu?table=${selectedTable.tableNumber}`}
                    target="_blank"
                    className="inline-block px-4 py-2 rounded-xl bg-forest-900 text-cream-50 font-bold text-xs"
                  >
                    Simulate Customer QR Scan
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted text-center py-10">Select a table to view details.</p>
          )}
        </div>
      </div>

      {/* Bill Settlement Modal */}
      {billModalOpen && tableDetails?.sessions?.[0] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-float border border-cream-border space-y-4">
            <div className="flex items-center justify-between border-b border-cream-border pb-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-forest-900">
                  Bill — {selectedTable.displayName}
                </h3>
                <span className="text-xs text-muted">
                  Session: {tableDetails.sessions[0].sessionCode}
                </span>
              </div>
              <button
                onClick={() => setBillModalOpen(false)}
                className="p-1 text-muted hover:text-charcoal-900"
              >
                ✕
              </button>
            </div>

            {/* Orders summary */}
            <div className="max-h-48 overflow-y-auto custom-scrollbar space-y-2">
              {tableDetails.sessions[0].orders?.map((ord: any) => (
                <div key={ord.id} className="p-2.5 rounded-xl bg-cream-50 border border-cream-border text-xs flex justify-between">
                  <div>
                    <span className="font-bold text-forest-900 block">#{ord.orderNumber}</span>
                    <span className="text-[10px] text-muted">
                      {ord.items?.map((i: any) => `${i.quantity}× ${i.menuItem?.name}`).join(", ")}
                    </span>
                  </div>
                  <span className="font-extrabold text-forest-900">₹{ord.total.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Totals Calculation */}
            <div className="p-3.5 rounded-2xl bg-cream-50 border border-cream-border space-y-1.5 text-xs">
              <div className="flex justify-between text-muted">
                <span>Subtotal:</span>
                <span className="font-semibold text-charcoal-900">
                  ₹{tableDetails.sessions[0].orders?.reduce((acc: number, o: any) => acc + o.subtotal, 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-muted">
                <span>GST (5%):</span>
                <span className="font-semibold text-charcoal-900">
                  ₹{tableDetails.sessions[0].orders?.reduce((acc: number, o: any) => acc + o.tax, 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-forest-900 font-serif font-bold text-base pt-1 border-t border-cream-border">
                <span>Final Payable Total:</span>
                <span className="text-terracotta-500">
                  ₹{tableDetails.sessions[0].orders?.reduce((acc: number, o: any) => acc + o.total, 0).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-forest-900 block">Select Payment Method</label>
              <div className="grid grid-cols-3 gap-2">
                {["UPI", "CASH", "CARD"].map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setSelectedPaymentMethod(method)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-colors ${
                      selectedPaymentMethod === method
                        ? "bg-forest-900 text-cream-50 border-forest-900"
                        : "bg-cream-50 text-charcoal-900 border-cream-border hover:bg-cream-100"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {/* Settle & Close Button */}
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBillModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-muted hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleSettleAndClose(selectedPaymentMethod)}
                className="px-5 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-cream-50 font-bold text-xs shadow-soft transition-colors flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-mustard-400" />
                <span>Mark Paid ({selectedPaymentMethod}) & Close Table</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
