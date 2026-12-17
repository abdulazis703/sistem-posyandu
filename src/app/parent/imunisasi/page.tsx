"use client";

import React from "react";
import Link from "next/link";
import { ImmunizationScheduleSection } from "@/components/immunization/ImmunizationScheduleSection";

export default function ParentImunisasiPage() {
  return (
    <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/parent/dashboard" className="hover:text-emerald-700">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-semibold">Jadwal Imunisasi Dasar</span>
        </div>

        <Link
          href="/parent/pengumuman?tab=jadwal-imunisasi"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:bg-slate-50 shadow-2xs transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">event_available</span>
          <span>Lihat Pengumuman Posyandu</span>
        </Link>
      </div>

      <ImmunizationScheduleSection />
    </div>
  );
}
