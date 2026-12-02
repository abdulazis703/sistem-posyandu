"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase";
import { StaffSidebar } from "@/components/common/StaffSidebar";
import { StaffHeader } from "@/components/common/StaffHeader";
import { StaffBottomBar } from "@/components/common/StaffBottomBar";
import { PageTransition } from "@/components/ui/PageTransition";

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [, setSearchQuery] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [isRoleMismatch, setIsRoleMismatch] = useState(false);

  useEffect(() => {
    let mounted = true;
    getCurrentUser()
      .then((user) => {
        if (!mounted) return;
        if (user && user.role === "parent") {
          setIsRoleMismatch(true);
          router.replace("/parent/dashboard");
          return;
        }
        setAuthChecked(true);
      })
      .catch(() => {
        if (mounted) setAuthChecked(true);
      });

    return () => {
      mounted = false;
    };
  }, [router]);

  if (!authChecked || isRoleMismatch) {
    return (
      <div className="min-h-dvh bg-slate-50 flex items-center justify-center p-4 text-xs text-[#6f7a6e]">
        {isRoleMismatch ? "Mengalihkan ke portal Orang Tua..." : "Memverifikasi akses akun..."}
      </div>
    );
  }

  return (
    <div
      style={{ "--sidebar-width": sidebarCollapsed ? "5rem" : "16rem" } as React.CSSProperties}
      className="min-h-dvh lg:h-screen lg:overflow-hidden bg-slate-50 overflow-x-clip lg:flex"
    >
      {/* Desktop Sidebar (hidden on mobile <lg, diam saat halaman di-scroll) */}
      <Suspense fallback={<div className="hidden lg:block w-64 lg:h-screen bg-white shrink-0" />}>
        <StaffSidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((v) => !v)} />
      </Suspense>

      {/* Main Content Area — hanya area <main> yang scroll vertikal di desktop */}
      <div className="flex-1 flex flex-col min-w-0 lg:h-screen lg:overflow-hidden">
        {/* App Header */}
        <Suspense fallback={<div className="h-[calc(4rem+env(safe-area-inset-top))] bg-white border-b border-[#e2ebe5]" />}>
          <StaffHeader onSearch={(q) => setSearchQuery(q)} />
        </Suspense>

        {/* Content */}
        <main className="flex-1 min-w-0 w-full lg:overflow-y-auto pt-[calc(4rem+env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-8">
          <Suspense fallback={<div className="p-8 text-xs text-[#6f7a6e]">Memuat halaman...</div>}>
            <PageTransition>{children}</PageTransition>
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <Suspense fallback={null}>
        <StaffBottomBar />
      </Suspense>
    </div>
  );
}
