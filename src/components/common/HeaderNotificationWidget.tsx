"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Announcement } from "@/lib/mockData";
import { useAnnouncementsRealtime } from "@/app/hooks/useAnnouncementsRealtime";

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  unread: boolean;
  type: "schedule" | "exam" | "warning" | "info";
  tabParam?: string;
}

interface HeaderNotificationWidgetProps {
  announcementHref?: string;
}

const READ_NOTIF_STORAGE_KEY = "sipenting_read_notif_ids_v1";

function formatRelativeTime(isoOrDate?: string): string {
  if (!isoOrDate) return "Baru saja";
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;

  const diffMs = Date.now() - parsed.getTime();
  if (diffMs < 60_000) return "Baru saja";
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return parsed.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function mapAnnouncementToNotification(
  ann: Announcement,
  readIds: Set<string>
): NotificationItem {
  let type: NotificationItem["type"] = "info";
  let tabParam = "edukasi-gizi";

  if (ann.category === "Jadwal Posyandu") {
    type = "schedule";
    tabParam = "jadwal-posyandu";
  } else if (ann.category === "Imunisasi") {
    type = "exam";
    tabParam = "jadwal-imunisasi";
  } else if (ann.isImportant) {
    type = "warning";
    tabParam = "edukasi-gizi";
  }

  return {
    id: ann.id,
    title: ann.title,
    description: ann.content,
    time: formatRelativeTime(ann.createdAt || ann.date),
    unread: !readIds.has(ann.id),
    type,
    tabParam,
  };
}

export function HeaderNotificationWidget({
  announcementHref = "/parent/pengumuman",
}: HeaderNotificationWidgetProps) {
  const router = useRouter();
  const { announcements } = useAnnouncementsRealtime();
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(READ_NOTIF_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setReadIds(new Set(parsed.filter((id): id is string => typeof id === "string")));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistReadIds = (nextSet: Set<string>) => {
    setReadIds(nextSet);
    try {
      window.localStorage.setItem(READ_NOTIF_STORAGE_KEY, JSON.stringify(Array.from(nextSet)));
    } catch {
      // ignore storage errors
    }
  };

  const notifications = useMemo(
    () =>
      announcements
        .slice(0, 8)
        .map((ann) => mapAnnouncementToNotification(ann, readIds)),
    [announcements, readIds]
  );

  const unreadCount = notifications.filter((n) => n.unread).length;

  // Close popover when clicked outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const markAllAsRead = () => {
    const next = new Set(readIds);
    notifications.forEach((n) => next.add(n.id));
    persistReadIds(next);
  };

  const markItemAsRead = (id: string) => {
    const next = new Set(readIds);
    next.add(id);
    persistReadIds(next);
  };

  // Pastikan rute tujuan selalu merupakan rute internal dashboard yang memiliki Sidebar
  const resolveTargetUrl = (item: NotificationItem): string => {
    if (item.tabParam) {
      return `${announcementHref}?tab=${item.tabParam}`;
    }
    return announcementHref;
  };

  const handleNotificationClick = (item: NotificationItem) => {
    // 1. Otomatis ubah status notifikasi menjadi dibaca
    markItemAsRead(item.id);
    // 2. Tutup popover notifikasi secara otomatis
    setIsOpen(false);
    // 3. Navigasikan ke rute internal dashboard yang memiliki Sidebar
    const targetUrl = resolveTargetUrl(item);
    router.push(targetUrl);
  };

  const getIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "schedule":
        return <span className="material-symbols-outlined text-[18px] text-[#15803d]">event</span>;
      case "exam":
        return <span className="material-symbols-outlined text-[18px] text-[#00652c]">verified</span>;
      case "warning":
        return <span className="material-symbols-outlined text-[18px] text-[#ba1a1a]">warning</span>;
      default:
        return <span className="material-symbols-outlined text-[18px] text-[#2e6a41]">notifications</span>;
    }
  };

  return (
    <div className="relative" ref={popoverRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-[#3f493f] hover:text-[#0b1c30] hover:bg-[#eff4ff] transition-colors cursor-pointer select-none"
        title="Notifikasi Sistem"
        aria-label="Buka notifikasi"
      >
        <span className="material-symbols-outlined text-[22px]">notifications</span>

        {/* Dynamic Red Badge if unread exists */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#ba1a1a] text-white text-[10px] font-bold rounded-full ring-2 ring-white flex items-center justify-center leading-none">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Popover Dropdown */}
      <div
        aria-hidden={!isOpen}
        className={`fixed inset-x-3 top-16 mx-auto w-auto max-w-md z-50 max-h-[75vh] overflow-y-auto lg:absolute lg:inset-x-auto lg:right-0 lg:left-auto lg:top-full lg:mt-2 lg:mx-0 lg:w-96 lg:max-w-none lg:max-h-none lg:overflow-visible bg-white rounded-2xl shadow-xl border border-[#e2ebe5] transition-all duration-200 ease-out origin-top-right ${isOpen
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto visible"
            : "opacity-0 scale-95 -translate-y-1.5 pointer-events-none invisible"
          }`}
      >
        {/* Header */}
        <div className="p-4 border-b border-[#f1f5f9] flex items-center justify-between bg-white rounded-t-2xl">
          <div className="flex items-center gap-2">
            <h3 className="font-heading text-sm font-bold text-[#0b1c30]">Notifikasi</h3>
            {unreadCount > 0 ? (
              <span className="px-2 py-0.5 rounded-full bg-[#ffdad6] text-[#ba1a1a] text-[10px] font-bold">
                {unreadCount} Baru
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-[#f1f5f9] text-[#6f7a6e] text-[10px] font-medium">
                Semua Dibaca
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="text-[11px] font-semibold text-[#15803d] hover:underline cursor-pointer"
            >
              Tandai Semua Dibaca
            </button>
          )}
        </div>

        {/* Notification Items List */}
        <div className="max-h-80 overflow-y-auto divide-y divide-[#f1f5f9]">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6f7a6e]">
              Belum ada notifikasi baru.
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                onClick={() => handleNotificationClick(item)}
                className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-[#f0fdf4] group ${item.unread ? "bg-[#ecfdf3]/50" : "bg-white"
                  }`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    handleNotificationClick(item);
                  }
                }}
              >
                <div className="w-8 h-8 rounded-xl bg-white border border-[#e2ebe5] shadow-xs flex items-center justify-center shrink-0 mt-0.5 group-hover:border-[#15803d]/40 transition-colors">
                  {getIcon(item.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className={`text-xs font-bold truncate transition-colors ${item.unread ? "text-[#0b1c30] group-hover:text-[#15803d]" : "text-[#4b5a53] group-hover:text-[#0b1c30]"}`}>
                      {item.title}
                    </p>
                    {item.unread && (
                      <span className="w-2 h-2 rounded-full bg-[#15803d] shrink-0" title="Belum dibaca" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#6f7a6e] leading-snug mt-0.5 line-clamp-2">
                    {item.description}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] text-[#94a3b8]">
                      {item.time}
                    </span>
                    <span className="text-[10px] text-[#15803d] font-semibold opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                      Buka Dashboard
                      <span className="material-symbols-outlined text-[12px]">chevron_right</span>
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-2.5 bg-[#f8f9ff] border-t border-[#e2ebe5] text-center rounded-b-2xl">
          <Link
            href={announcementHref}
            onClick={() => setIsOpen(false)}
            className="text-xs font-semibold text-[#15803d] hover:underline inline-flex items-center gap-1"
          >
            <span>Buka Seluruh Pengumuman di Dashboard</span>
            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
