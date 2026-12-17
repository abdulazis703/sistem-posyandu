"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUser, Home, Menu, User } from "lucide-react";
import { getCurrentUser, UserProfile } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const staffNavItems = [
  { href: "/staff/dashboard", label: "Dashboard", icon: "home", lucideIcon: "home" as const },
  { href: "/staff/balita", label: "Data Balita", icon: "child_care" },
  { href: "/staff/orang-tua", label: "Akun Orang Tua", icon: "group" },
  { href: "/staff/pemeriksaan", label: "Pemeriksaan", icon: "assignment" },
  { href: "/staff/monitoring", label: "Monitoring", icon: "monitoring" },
  { href: "/staff/imunisasi", label: "Imunisasi", icon: "vaccines" },
  { href: "/staff/laporan", label: "Laporan", icon: "bar_chart" },
  { href: "/staff/pengumuman", label: "Pengumuman & Jadwal", icon: "event_available" },
  { href: "/staff/profil", label: "Profil", icon: "account_circle", lucideIcon: "profile" as const },
];

interface StaffSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export function StaffSidebar({ collapsed: controlledCollapsed, onToggle }: StaffSidebarProps) {
  const pathname = usePathname();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    getCurrentUser().then((user) => setCurrentUser(user));
  }, []);

  const isControlled = controlledCollapsed !== undefined;
  const collapsed = isControlled ? controlledCollapsed : internalCollapsed;

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  const labelMotionClass = cn(
    "whitespace-nowrap overflow-hidden transition-all duration-200 ease-out",
    collapsed
      ? "opacity-0 -translate-x-2 max-w-0 pointer-events-none"
      : "opacity-100 translate-x-0 max-w-[180px]"
  );

  return (
    <aside
      className={cn(
        "hidden lg:flex lg:sticky lg:top-0 lg:h-screen h-dvh bg-white z-50 flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-r border-[#e2ebe5] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] overflow-hidden shrink-0",
        collapsed ? "w-20" : "w-64"
      )}
    >
      <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3 px-[22px] border-b border-[#f1f5f9] shrink-0">
          <img
            src="/foto/logo%20sipenting.jpg"
            alt="Logo SiPenting"
            className="w-9 h-9 rounded-lg object-cover shadow-xs shrink-0"
          />
          <div aria-hidden={collapsed} className={cn("flex flex-col min-w-0", labelMotionClass)}>
            <span className="font-heading text-lg font-bold text-[#00652c] leading-tight whitespace-nowrap">
              SiPenting
            </span>
            <span className="text-[10px] text-[#3f493f] font-medium whitespace-nowrap">
              Sistem Pemantauan Stunting
            </span>
          </div>
        </div>

        {/* Hamburger Toggle & MENU UTAMA tepat di atas Dashboard */}
        <div className="px-3 pt-3 pb-1">
          <button
            type="button"
            onClick={handleToggle}
            title={collapsed ? "Buka sidebar" : "Tutup sidebar"}
            aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
            className="flex items-center gap-3 w-full px-[18px] py-2 rounded-xl text-[#4b5a53] hover:bg-[#dcfce7] hover:text-[#166534] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5 shrink-0" />
            <span
              aria-hidden={collapsed}
              className={cn(
                "text-[11px] font-semibold uppercase tracking-wider text-[#6f7a6e]",
                labelMotionClass
              )}
            >
              MENU UTAMA
            </span>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-1 px-3">
          {staffNavItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/staff/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "group flex items-center gap-3 px-[18px] py-2.5 rounded-xl text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-[#22c55e]/30 text-[#166534] font-semibold"
                    : "text-[#4b5a53] hover:bg-[#dcfce7] hover:text-[#166534]"
                )}
              >
                {item.lucideIcon === "home" ? (
                  <Home
                    className={cn(
                      "w-5 h-5 shrink-0 transition-colors",
                      isActive ? "text-[#166534]" : "text-[#6f7a6e] group-hover:text-[#166534]"
                    )}
                  />
                ) : item.lucideIcon === "profile" ? (
                  <CircleUser
                    className={cn(
                      "w-5 h-5 shrink-0 transition-colors",
                      isActive ? "text-[#166534]" : "text-[#6f7a6e] group-hover:text-[#166534]"
                    )}
                  />
                ) : (
                  <span
                    className={cn(
                      "material-symbols-outlined text-[20px] shrink-0 transition-colors",
                      isActive ? "text-[#166534]" : "text-[#6f7a6e] group-hover:text-[#166534]"
                    )}
                  >
                    {item.icon}
                  </span>
                )}
                <span aria-hidden={collapsed} className={labelMotionClass}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Staff profile summary only (Avatar identik dengan header pojok kanan atas) */}
      <div
        className={cn(
          "m-3 p-2.5 rounded-xl flex items-center gap-2.5 transition-colors duration-200 border",
          collapsed
            ? "bg-transparent border-transparent"
            : "bg-[#eff4ff] border-[#becabc]/30"
        )}
        title={collapsed ? currentUser?.fullName || "Bidan Sri Wahyuni, A.Md.Keb" : undefined}
      >
        <div className="w-9 h-9 rounded-full bg-emerald-700 flex items-center justify-center text-white shadow-xs shrink-0">
          <User className="w-[18px] h-[18px]" />
        </div>
        <div aria-hidden={collapsed} className={cn("flex flex-col min-w-0", labelMotionClass)}>
          <span className="text-xs font-bold text-[#0b1c30] whitespace-nowrap truncate">
            {currentUser?.fullName || "Bidan Sri Wahyuni, A.Md.Keb"}
          </span>
          <span className="text-[11px] text-[#6f7a6e] whitespace-nowrap truncate">
            Petugas
          </span>
        </div>
      </div>
    </aside>
  );
}
