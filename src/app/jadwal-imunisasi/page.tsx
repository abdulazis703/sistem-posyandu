"use client";

import React from "react";
import Link from "next/link";
import { ImmunizationScheduleSection } from "@/components/immunization/ImmunizationScheduleSection";

export default function JadwalImunisasiPublikPage() {
  return (
    <div className="min-h-screen bg-[#f8faf9] text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#e2ebe5]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/foto/logo%20sipenting.jpg"
              alt="Logo SiPenting"
              className="w-9 h-9 rounded-xl object-cover shadow-xs"
            />
            <div className="flex flex-col">
              <span className="font-heading text-lg font-extrabold text-[#14532d] leading-tight">
                SiPenting
              </span>
              <span className="text-[10px] font-medium text-[#15803d]">
                Posyandu Digital Terpadu
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Beranda</span>
            </Link>
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#15803d] hover:bg-[#166534] shadow-xs transition-colors"
            >
              Masuk Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <ImmunizationScheduleSection />
      </main>
    </div>
  );
}
