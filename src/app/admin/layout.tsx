"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/admin/login";

  if (isLoginPage) {
    return <div className="min-h-screen bg-cream-100">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-[#F8F6F0] flex text-charcoal-900">
      {/* Deep Forest Green Sidebar */}
      <AdminSidebar />

      {/* Main Admin Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader />
        <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
}
