"use client";

import React, { useEffect, useState, useRef } from "react";
import QRCode from "qrcode";
import { BotanicalCorner } from "@/components/brand/BotanicalDecoration";
import { Logo } from "@/components/brand/Logo";
import { Download, Printer, Copy, Check, QrCode, Sparkles } from "lucide-react";

export default function AdminQRGeneratorPage() {
  const [tables, setTables] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<any | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [hostOrigin, setHostOrigin] = useState("");
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHostOrigin(window.location.origin);
    }
  }, []);

  const fetchTables = async () => {
    try {
      const res = await fetch("/api/tables");
      const data = await res.json();
      if (data.tables) {
        setTables(data.tables);
        if (data.tables.length > 0) {
          handleSelectTable(data.tables[0]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const handleSelectTable = async (table: any) => {
    setSelectedTable(table);
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const targetUrl = `${origin}/menu?table=${table.tableNumber}`;

    try {
      const url = await QRCode.toDataURL(targetUrl, {
        width: 320,
        margin: 1.5,
        color: {
          dark: "#123326", // Deep forest green
          light: "#FFFFFF",
        },
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error("QR generation error", err);
    }
  };

  const currentTargetUrl = selectedTable
    ? `${hostOrigin}/menu?table=${selectedTable.tableNumber}`
    : "";

  const handleCopyLink = () => {
    if (!currentTargetUrl) return;
    navigator.clipboard.writeText(currentTargetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl || !selectedTable) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `DesiSwaad_${selectedTable.tableNumber}_QR.png`;
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-cream-border shadow-xs">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest-900">QR Code Table Stands</h1>
          <p className="text-xs text-muted">
            Generate and print branded digital ordering stands for each dining table.
          </p>
        </div>

        {selectedTable && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-cream-50 hover:bg-cream-100 border border-cream-border text-xs font-bold text-forest-900 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? "Copied!" : "Copy Link"}</span>
            </button>

            <button
              onClick={handleDownloadQR}
              className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-cream-50 hover:bg-cream-100 border border-cream-border text-xs font-bold text-forest-900 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download PNG</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-forest-900 hover:bg-forest-800 text-cream-50 text-xs font-bold shadow-soft transition-colors"
            >
              <Printer className="w-4 h-4 text-mustard-500" />
              <span>Print Table Stand</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table Selector (Left Column) */}
        <div className="bg-white rounded-3xl border border-cream-border p-5 shadow-xs space-y-3">
          <h3 className="font-serif font-bold text-base text-forest-900">Select Table</h3>

          <div className="grid grid-cols-3 gap-2">
            {tables.map((table) => {
              const isSelected = selectedTable?.id === table.id;
              return (
                <button
                  key={table.id}
                  onClick={() => handleSelectTable(table)}
                  className={`p-3 rounded-2xl text-xs font-bold border transition-all ${
                    isSelected
                      ? "bg-forest-900 text-cream-50 border-forest-900 shadow-soft"
                      : "bg-cream-50 text-charcoal-900 border-cream-border hover:bg-cream-100"
                  }`}
                >
                  <div className="text-sm font-serif">{table.tableNumber}</div>
                  <div className="text-[10px] font-normal opacity-80">{table.displayName}</div>
                </button>
              );
            })}
          </div>

          {selectedTable && (
            <div className="pt-3 border-t border-cream-border text-xs text-muted space-y-1">
              <span className="block font-bold text-forest-900">Target QR Destination:</span>
              <span className="block font-mono text-[11px] text-forest-800 break-all p-2 rounded-xl bg-cream-50 border border-cream-border">
                {currentTargetUrl}
              </span>
            </div>
          )}
        </div>

        {/* Printable Stand Preview (Right 2 Columns) */}
        <div className="lg:col-span-2 flex items-center justify-center p-4">
          {selectedTable && qrDataUrl ? (
            <div
              ref={printRef}
              className="w-full max-w-sm bg-cream-100 rounded-3xl border-4 border-forest-900 p-8 shadow-float relative overflow-hidden text-center space-y-5"
            >
              {/* Botanical corners */}
              <BotanicalCorner position="top-right" opacity="opacity-15" />
              <BotanicalCorner position="bottom-left" opacity="opacity-15" />

              {/* Header */}
              <div className="space-y-1 relative z-10">
                <div className="flex justify-center">
                  <Logo variant="dark" />
                </div>
                <p className="text-[11px] font-bold text-mustard-600 tracking-widest uppercase pt-1">
                  Tabletop Digital Ordering
                </p>
              </div>

              {/* Table Number Pill */}
              <div className="relative z-10 inline-block px-5 py-1.5 rounded-full bg-forest-900 text-cream-50 font-serif font-bold text-lg shadow-soft tracking-wide">
                {selectedTable.displayName.toUpperCase()}
              </div>

              {/* The QR Code Card */}
              <div className="relative z-10 bg-white p-4 rounded-3xl shadow-soft border-2 border-cream-border inline-block">
                <img
                  src={qrDataUrl}
                  alt={`QR for ${selectedTable.displayName}`}
                  className="w-52 h-52 mx-auto rounded-xl"
                />
                <span className="text-[10px] font-extrabold text-muted tracking-widest uppercase block mt-2">
                  SCAN TO ORDER
                </span>
              </div>

              {/* Subtitle */}
              <div className="relative z-10 space-y-1 text-forest-900">
                <h4 className="font-serif font-bold text-base">
                  Scan with your phone camera
                </h4>
                <p className="text-xs text-muted max-w-[240px] mx-auto leading-relaxed">
                  Browse our full menu, customize dishes, and order directly from your seat.
                </p>
              </div>

              {/* Footer */}
              <div className="relative z-10 pt-2 border-t border-cream-border/70 text-[10px] text-muted font-medium">
                Desi Swaad • Kulkarni Baug, Nashik
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted">Select a table to preview the QR stand.</p>
          )}
        </div>
      </div>
    </div>
  );
}
