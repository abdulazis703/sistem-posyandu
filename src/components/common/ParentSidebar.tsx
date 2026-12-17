"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUser, Home, Menu, User } from "lucide-react";
import { getCurrentUser, UserProfile } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const parentNavItems = [
  { href: "/parent/dashboard", label: "Dashboard", icon: "home", lucideIcon: "home" as const, key: "dashboard" },
  { href: "/parent/grafik", label: "Balita Saya", icon: "child_care", key: "balita-saya" },
  { href: "/parent/riwayat", label: "Riwayat Pemeriksaan", icon: "clinical_notes", key: "riwayat" },
  { href: "/parent/imunisasi", label: "Imunisasi", icon: "vaccines", key: "imunisasi" },
  { href: "/parent/pengumuman", label: "Pengumuman & Jadwal", icon: "event_available", key: "pengumuman" },
  { href: "/parent/profil", label: "Profil", icon: "account_circle", lucideIcon: "profile" as const, key: "profil" },
];

interface ParentSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export function ParentSidebar({ collapsed: controlledCollapsed, onToggle }: ParentSidebarProps) {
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
        "hidden lg:flex lg:sticky lg:top-0 lg:h-screen h-dvh bg-white text-[#0b1c30] z-50 flex-col justify-between border-r border-[#e2ebe5] shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] overflow-hidden shrink-0",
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
            <span className="text-[11px] text-[#4b5a53] leading-none mt-0.5 whitespace-nowrap">
              Posyandu Digital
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

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1 px-3">
          {parentNavItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/parent/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.key}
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

      {/* Parent Profile Summary Only (Avatar identik dengan header pojok kanan atas) */}
      <div
        className={cn(
          "m-3 p-2.5 rounded-xl flex items-center gap-2.5 transition-colors duration-200 border",
          collapsed
            ? "bg-transparent border-transparent"
            : "bg-[#eff4ff] border-[#becabc]/30"
        )}
        title={collapsed ? currentUser?.fullName || "Orang Tua" : undefined}
      >
        <div className="w-9 h-9 rounded-full bg-emerald-700 flex items-center justify-center text-white shadow-xs shrink-0">
          <User className="w-[18px] h-[18px]" />
        </div>
        <div aria-hidden={collapsed} className={cn("flex flex-col min-w-0", labelMotionClass)}>
          <span className="text-xs font-semibold text-[#0b1c30] whitespace-nowrap truncate">
            {currentUser?.fullName || "Orang Tua"}
          </span>
          <span className="text-[11px] text-[#4b5a53] whitespace-nowrap truncate">
            Orang Tua / Wali
          </span>
        </div>
      </div>
    </aside>
  );
}
