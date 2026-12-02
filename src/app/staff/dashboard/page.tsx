"use client";

import React, { useState } from "react";
import Link from "next/link";
import useChildrenData from '@/app/hooks/useChildrenData';
import { StuntingBadge } from '@/components/ui/badge';
import { TumbuhKuLoader } from '@/components/ui/TumbuhKuLoader';
import AttendanceDashboard from '@/components/analytics/AttendanceDashboard';
import StatusComparisonChart from '@/components/analytics/StatusComparisonChart';

export default function StaffDashboardPage() {
  const [selectedFilter, setSelectedFilter] = useState("all");

  const { children, loading, hasCustomData, resetChildren } = useChildrenData();

  if (loading) {
    return (
      <TumbuhKuLoader
        message="Memuat Data Posyandu..."
        subMessage="Menyiapkan dasbor operasional & analitik SKDN..."
      />
    );
  }

  const totalBalita = children.length;
  const examinedCount = children.filter((c) => c.weight > 0 || c.lastExamDate).length;
  const coveragePercent = totalBalita > 0 ? ((examinedCount / totalBalita) * 100).toFixed(1) : "0";

  const normalCount = children.filter((c) => c.stuntingStatus === "Normal").length;
  const tinggiCount = children.filter((c) => c.stuntingStatus === "Tinggi").length;
  const stuntingCount = children.filter(
    (c) => c.stuntingStatus === "Stunting" || c.stuntingStatus.includes("Pendek")
  ).length;
  const wastingCount = children.filter(
    (c) => c.wastingStatus === "Risiko Wasting" || c.wastingStatus.includes("Kurang") || c.wastingStatus.includes("Buruk")
  ).length;

  const normalPercent = totalBalita > 0 ? ((normalCount / totalBalita) * 100).toFixed(1) : "0";
  const tinggiPercent = totalBalita > 0 ? ((tinggiCount / totalBalita) * 100).toFixed(1) : "0";
  const stuntingPercent = totalBalita > 0 ? ((stuntingCount / totalBalita) * 100).toFixed(1) : "0";
  const wastingPercent = totalBalita > 0 ? ((wastingCount / totalBalita) * 100).toFixed(1) : "0";

  const atRiskChildren = children.filter(
    (c) =>
      c.riskFlag !== "NORMAL" ||
      c.stuntingStatus === "Stunting" ||
      c.stuntingStatus.includes("Pendek") ||
      c.wastingStatus === "Risiko Wasting" ||
      c.wastingStatus.includes("Kurang") ||
      c.wastingStatus.includes("Buruk") ||
      c.bbuStatus === "Risiko Berat Badan Kurang"
  );

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6 sm:gap-8">
      {/* Top Greeting & Operational Hero Banner Card (2-Column Grid) */}
      <header className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Kolom Kiri (7 cols): Teks & Tombol Aksi */}
        <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-center gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-medium border border-emerald-200/60">
                <span className="material-symbols-outlined text-[16px] text-emerald-700">verified</span>
                Sistem Pemantauan Rutin SKDN
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-medium border border-emerald-200/60">
                <span className="material-symbols-outlined text-[16px] text-emerald-700">location_on</span>
                Posyandu Melati 1 s/d 4
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500 font-medium">Sinkronisasi Terakhir: 10 Menit Lalu</span>
            </div>
            <h1 className="font-heading text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
              Dasbor Operasional Petugas &amp; Kader Posyandu
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-xl">
              Pantau kelengkapan penimbangan balita bulanan, tren pertumbuhan, dan deteksi dini risiko stunting secara terpadu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {hasCustomData && (
              <button
                onClick={() => {
                  if (confirm("Reset seluruh data balita ke data awal default?")) {
                    resetChildren();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 transition-all text-xs font-semibold shadow-xs border border-slate-200 cursor-pointer"
                title="Reset data ke default"
              >
                <span className="material-symbols-outlined text-[16px]">restart_alt</span>
                <span>Reset Data</span>
              </button>
            )}
            <Link
              href="/staff/laporan"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-all text-xs font-semibold shadow-xs border border-slate-200/90"
            >
              <span className="material-symbols-outlined text-[18px] text-slate-500">download</span>
              <span>Unduh Rekap SKDN</span>
            </Link>
            <Link
              href="/staff/pemeriksaan"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-all text-xs font-semibold shadow-xs"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>+ Catat Pemeriksaan</span>
            </Link>
          </div>
        </div>

        {/* Kolom Kanan (5 cols): Foto Utuh & Transisi Halus */}
        <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[250px] lg:min-h-full bg-slate-50">
          <img
            src="/foto/tbbalita.jpg"
            alt="Pengukuran panjang badan balita di Posyandu"
            className="absolute inset-0 w-full h-full object-cover object-top"
          />
          {/* Gradasi tipis di tepi kiri gambar untuk transisi lembut */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white via-white/20 to-transparent pointer-events-none"
          />
        </div>
      </header>

      {/* 4 Stat Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        {/* Card 1: Total Balita */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200/80 flex flex-col items-center justify-center text-center gap-3 hover:shadow-sm transition-all">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700 shrink-0 border border-emerald-100">
            <span className="material-symbols-outlined text-[26px]">child_care</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xs font-semibold text-slate-600">Total Balita Terdaftar</span>
            <span className="text-xs text-slate-500">Sasaran Wilayah Binaan (S)</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-baseline justify-center gap-2">
              <span className="font-heading text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">{totalBalita}</span>
              <span className="text-xs text-slate-500 font-medium">Jiwa</span>
            </div>
            <div className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-medium">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              <span>{hasCustomData ? "Sinkron Data Impor Terkini" : "+12 anak baru bulan ini"}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Pemeriksaan Bulan Ini */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200/80 flex flex-col items-center justify-center text-center gap-3 hover:shadow-sm transition-all">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700 shrink-0 border border-emerald-100">
            <span className="material-symbols-outlined text-[26px]">fact_check</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xs font-semibold text-slate-600">Pemeriksaan Bulan Ini</span>
            <span className="text-xs text-slate-500">Cakupan Penimbangan (D/S)</span>
          </div>
          <div className="w-full flex flex-col items-center gap-2.5">
            <div className="flex items-baseline justify-center gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="font-heading text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">{examinedCount}</span>
                <span className="text-sm text-slate-500 font-medium">/ {totalBalita}</span>
              </div>
              <span className="text-xs font-bold text-emerald-700">({coveragePercent}%)</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${coveragePercent}%` }}></div>
            </div>
            <div className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-medium border border-emerald-200/60">
              <span className="material-symbols-outlined text-[14px]">schedule</span>
              <span>Cakupan tercatat sistem</span>
            </div>
          </div>
        </div>

        {/* Card 3: Balita Perlu Ditinjau */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200/80 flex flex-col items-center justify-center text-center gap-3 hover:shadow-sm transition-all">
          <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center text-rose-700 shrink-0 border border-rose-100">
            <span className="material-symbols-outlined text-[26px]">warning</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xs font-semibold text-slate-600">Balita Perlu Ditinjau</span>
            <span className="text-xs text-slate-500">Atensi Klinis & Konfirmasi</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-baseline justify-center gap-2">
              <span className="font-heading text-3xl lg:text-4xl font-extrabold text-rose-700 tracking-tight">{atRiskChildren.length}</span>
              <span className="text-xs text-slate-500 font-medium">Balita</span>
            </div>
            <div className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-medium border border-rose-200/70">
              <span className="material-symbols-outlined text-[14px]">priority_high</span>
              <span>{stuntingCount} Stunting, {wastingCount} Risiko Wasting</span>
            </div>
          </div>
        </div>

        {/* Card 4: Posyandu Binaan */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-xs border border-slate-200/80 flex flex-col items-center justify-center text-center gap-3 hover:shadow-sm transition-all">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0 border border-slate-200/80">
            <span className="material-symbols-outlined text-[26px]">location_city</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-xs font-semibold text-slate-600">Pos Layanan Terbuka</span>
            <span className="text-xs text-slate-500">Kelurahan Sukamaju</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-baseline justify-center gap-2">
              <span className="font-heading text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">4</span>
              <span className="text-xs text-slate-500 font-medium">Posyandu Aktif</span>
            </div>
            <div className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-medium border border-emerald-200/60">
              <span className="material-symbols-outlined text-[14px]">check_circle</span>
              <span>100% Pos Terkoneksi Real-time</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2 Fitur Analitik Grafik Garis (Line Chart): Kehadiran 1 Tahun & Tren Status Gizi */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 sm:gap-8">
        <AttendanceDashboard />
        <StatusComparisonChart />
      </section>

      {/* Analytics & Cases: Full Width */}
      <div className="flex flex-col gap-6 sm:gap-8 w-full">
        {/* Growth Status Breakdown Card */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/80">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div>
              <h3 className="font-heading text-base font-bold text-slate-900">
                Distribusi Status Pertumbuhan & Risiko Stunting (TB/U)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Berdasarkan standar antropometri WHO 2006 & Kemenkes RI 2024
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600">Wilayah:</span>
              <select
                value={selectedFilter}
                onChange={(e) => setSelectedFilter(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:ring-2 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="all">Semua Posyandu Melati</option>
                <option value="melati-1">Posyandu Melati 01</option>
                <option value="melati-2">Posyandu Melati 02</option>
                <option value="melati-3">Posyandu Melati 03</option>
                <option value="melati-4">Posyandu Melati 04</option>
              </select>
            </div>
          </div>

          {/* Distribution Bar visual */}
          <div className="my-6">
            <div className="flex h-5 w-full rounded-full overflow-hidden shadow-xs gap-0.5 bg-slate-100">
              <div style={{ width: `${normalPercent}%` }} className="bg-emerald-600 transition-all" title={`Normal (${normalPercent}%)`}></div>
              <div style={{ width: `${tinggiPercent}%` }} className="bg-sky-500 transition-all" title={`Tinggi (${tinggiPercent}%)`}></div>
              <div style={{ width: `${stuntingPercent}%` }} className="bg-rose-500 transition-all" title={`Stunting (${stuntingPercent}%)`}></div>
              <div style={{ width: `${wastingPercent}%` }} className="bg-amber-500 transition-all" title={`Risiko Wasting (${wastingPercent}%)`}></div>
            </div>

            {/* Legend & Count */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                  <span className="text-xs font-semibold text-slate-800">Normal (PB/U)</span>
                </div>
                <p className="font-heading text-xl font-bold text-emerald-700 mt-2">
                  {normalCount} <span className="text-xs font-normal text-slate-500">anak</span>
                </p>
                <span className="text-xs text-slate-500">{normalPercent}% dari sasaran</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                  <span className="text-xs font-semibold text-slate-800">Tinggi (PB/U)</span>
                </div>
                <p className="font-heading text-xl font-bold text-sky-700 mt-2">
                  {tinggiCount} <span className="text-xs font-normal text-slate-500">anak</span>
                </p>
                <span className="text-xs text-slate-500">{tinggiPercent}% di atas +2 SD</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                  <span className="text-xs font-semibold text-slate-800">Stunting (PB/U)</span>
                </div>
                <p className="font-heading text-xl font-bold text-rose-700 mt-2">
                  {stuntingCount} <span className="text-xs font-normal text-slate-500">anak</span>
                </p>
                <span className="text-xs text-slate-500">{stuntingPercent}% di bawah -2 SD</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span className="text-xs font-semibold text-slate-800">Risiko Wasting (IMT/U)</span>
                </div>
                <p className="font-heading text-xl font-bold text-amber-700 mt-2">
                  {wastingCount} <span className="text-xs font-normal text-slate-500">anak</span>
                </p>
                <span className="text-xs text-slate-500">{wastingPercent}% perlu atensi gizi</span>
              </div>
            </div>
          </div>
        </div>

        {/* Children Needing Review Table */}
        <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
          <div className="p-5 sm:p-6 pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse"></span>
                <h3 className="font-heading text-base font-bold text-slate-900">
                  Balita Membutuhkan Perhatian & Tindak Lanjut Klinis
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Daftar balita dengan indikator antropometri di luar batas rujukan normal atau faltering growth.
              </p>
            </div>
            <Link
              href="/staff/monitoring"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
            >
              <span>Lihat Seluruh Kasus</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-slate-500 uppercase text-xs font-semibold border-b border-slate-100">
                  <th className="py-3.5 px-5">Nama Balita & Umur</th>
                  <th className="py-3.5 px-4">Orang Tua / Wali</th>
                  <th className="py-3.5 px-4">BB / TB Terakhir</th>
                  <th className="py-3.5 px-4">Z-Score (TB/U)</th>
                  <th className="py-3.5 px-4">Status / Indikasi</th>
                  <th className="py-3.5 px-5 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {atRiskChildren.map((child) => (
                  <tr key={child.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-800 font-bold flex items-center justify-center shrink-0 text-xs">
                          {child.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{child.name}</p>
                          <span className="text-xs text-slate-500">
                            {child.ageMonths} Bulan • {child.gender === "L" ? "Laki-laki" : "Perempuan"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-800">{child.parentName}</p>
                      <span className="text-xs text-slate-500">{child.posyandu}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-900">{child.weight} kg</span> /{" "}
                      <span className="font-semibold text-slate-900">{child.height} cm</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-rose-700">{child.zScoreTbU} SD</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StuntingBadge status={child.stuntingStatus} />
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <Link
                        href={`/staff/balita/${child.id}`}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-semibold text-xs transition-all inline-flex items-center gap-1 shadow-xs"
                      >
                        <span>Tinjau</span>
                        <span className="material-symbols-outlined text-[14px]">visibility</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
