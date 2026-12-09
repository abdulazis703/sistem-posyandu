"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import useChildrenData from "@/app/hooks/useChildrenData";
import { getCurrentUser, getChildExamRecords, UserProfile } from "@/lib/supabase";
import { ExamRecord } from "@/lib/mockData";
import { NutritionBadge } from "@/components/ui/badge";
import { FuzzyGrowthChart } from "@/components/growth/FuzzyGrowthChart";
import { calculateDetailedAge } from "@/lib/ageHelper";
import { analyzeGrowthFuzzy } from "@/utils/fuzzyNutrition";

export default function GrafikPertumbuhanParentPage() {
  const [selectedChildIndex, setSelectedChildIndex] = useState(0);
  const [activeCurveTab, setActiveCurveTab] = useState<"bbtb" | "bb" | "tb" | "imt">("bbtb");
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [exams, setExams] = useState<ExamRecord[]>([]);

  useEffect(() => {
    let mounted = true;
    getCurrentUser()
      .then((user) => {
        if (mounted) setCurrentUser(user);
      })
      .finally(() => {
        if (mounted) setLoadingUser(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Auth-First Query Gating + Filter eksplisit parent_id (fallback parent-1 pada mode lokal)
  const resolvedParentId = currentUser?.id || "parent-1";
  const { children: myChildren, loading: loadingChildren } = useChildrenData({
    parentId: resolvedParentId,
    enabled: !loadingUser,
  });

  const activeChildForEffect = myChildren[selectedChildIndex] || myChildren[0];

  useEffect(() => {
    if (!activeChildForEffect?.id) {
      setExams([]);
      return;
    }

    let mounted = true;
    getChildExamRecords(activeChildForEffect.id, {
      name: activeChildForEffect.name,
      parentName: currentUser?.fullName || activeChildForEffect.parentName,
    }).then((records) => {
      if (mounted) setExams(records);
    });

    return () => {
      mounted = false;
    };
  }, [activeChildForEffect?.id, activeChildForEffect?.name, activeChildForEffect?.parentName, currentUser?.fullName]);

  const isLoading = loadingUser || loadingChildren;

  if (isLoading) {
    return (
      <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center text-xs text-slate-500">
          Memuat data pertumbuhan balita...
        </div>
      </div>
    );
  }

  if (myChildren.length === 0) {
    return (
      <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/parent/dashboard" className="hover:text-emerald-700">Dashboard</Link>
          <span>/</span>
          <span className="text-slate-800 font-semibold">Balita Saya</span>
        </div>

        <div className="bg-white rounded-2xl p-8 sm:p-10 border border-slate-200/80 shadow-xs text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-100">
            <span className="material-symbols-outlined text-[28px]">child_care</span>
          </div>
          <h1 className="font-heading text-lg sm:text-xl font-bold text-slate-900">
            Belum Ada Balita Terdaftar
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            Akun <strong>{currentUser?.fullName || "Anda"}</strong> saat ini memiliki 0 data balita di sistem Posyandu. Grafik pertumbuhan akan tampil otomatis setelah petugas mendaftarkan buah hati Anda.
          </p>
          <div className="pt-2">
            <Link
              href="/parent/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Kembali ke Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeChild = myChildren[selectedChildIndex] || myChildren[0];
  const fuzzy = analyzeGrowthFuzzy({
    ageMonths: activeChild.ageMonths,
    gender: activeChild.gender || "L",
    weightKg: activeChild.weight,
    heightCm: activeChild.height,
  });

  return (
    <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6 sm:gap-8">
      {/* Top Utility Bar: Child Switcher & PDF Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/parent/dashboard" className="hover:text-emerald-700">Dashboard</Link>
          <span>/</span>
          <span className="text-slate-800 font-semibold">Balita Saya &amp; Grafik Pertumbuhan</span>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          {/* Child Switcher Dropdown */}
          <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-xl border border-slate-200/90 shadow-xs">
            <span className="material-symbols-outlined text-emerald-600 text-[18px]">family_restroom</span>
            <select
              value={selectedChildIndex}
              onChange={(e) => setSelectedChildIndex(Number(e.target.value))}
              className="bg-transparent text-base sm:text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
            >
              {myChildren.map((child, idx) => (
                <option key={child.id} value={idx}>
                  {child.name} ({child.ageMonths} Bulan)
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => alert("Mengunduh Buku KIA / KMS & Grafik IMT Digital format PDF...")}
            className="px-4 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:bg-slate-50 shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-slate-500">menu_book</span>
            <span>Unduh Buku KIA (PDF)</span>
          </button>
        </div>
      </div>

      {/* Child Header Profile Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-800 font-bold text-2xl flex items-center justify-center border border-emerald-200 shrink-0 overflow-hidden">
            {activeChild.fotoUrl ? (
              <img
                src={activeChild.fotoUrl}
                alt={activeChild.name}
                className="w-16 h-16 object-cover rounded-2xl"
              />
            ) : (
              activeChild.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-heading text-xl lg:text-2xl font-bold text-slate-900">
                {activeChild.name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium border border-slate-200">
                {activeChild.gender === "L" ? "Laki-laki" : "Perempuan"}
              </span>
              <NutritionBadge status={fuzzy.statusGizi.pbu} />
              <NutritionBadge status={fuzzy.statusGizi.imtu} />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-500">
              <span>NIK: <strong className="text-slate-800 font-semibold">{activeChild.nik}</strong></span>
              <span>•</span>
              <span>
                Umur Presisi: <strong className="text-emerald-800 font-bold">{calculateDetailedAge(activeChild.birthDate).textLong}</strong> ({activeChild.ageMonths} Bulan)
              </span>
              <span>•</span>
              <span>Lahir: <strong className="text-slate-800 font-semibold">{activeChild.birthDate}</strong></span>
              <span>•</span>
              <span>Posyandu: <strong className="text-slate-800 font-semibold">{activeChild.posyandu}</strong></span>
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
          <span className="text-xs text-slate-500 block">Pemeriksaan Terakhir</span>
          <span className="font-heading text-sm font-bold text-slate-900 block mt-0.5">
            {activeChild.lastExamDate}
          </span>
          <span className="text-xs text-emerald-700 font-medium">Tercatat di Posyandu</span>
        </div>
      </div>

      {/* 5 Biometric Metric Cards (Including IMT) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Card 1: BB */}
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-slate-500 block font-medium">Berat Badan</span>
          <p className="font-heading text-2xl lg:text-3xl font-extrabold text-slate-900 mt-1">
            {activeChild.weight} <span className="text-xs font-normal text-slate-500">kg</span>
          </p>
          <span
            className={`text-xs font-medium mt-1 block ${
              fuzzy.inputClassification.beratBadan === "Kurang"
                ? "text-rose-700"
                : fuzzy.inputClassification.beratBadan === "Lebih"
                ? "text-amber-700"
                : "text-emerald-700"
            }`}
          >
            {fuzzy.statusGizi.bbu}
          </span>
        </div>

        {/* Card 2: TB */}
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-slate-500 block font-medium">Panjang / Tinggi</span>
          <p className="font-heading text-2xl lg:text-3xl font-extrabold text-slate-900 mt-1">
            {activeChild.height} <span className="text-xs font-normal text-slate-500">cm</span>
          </p>
          <span
            className={`text-xs font-medium mt-1 block ${
              fuzzy.statusGizi.pbu === "Sangat Pendek" || fuzzy.statusGizi.pbu === "Pendek"
                ? "text-rose-700"
                : "text-emerald-700"
            }`}
          >
            PB/U: {fuzzy.statusGizi.pbu} ({fuzzy.zScores.pbu.toFixed(2)} SD)
          </span>
        </div>

        {/* Card 3: IMT */}
        <div className="p-4 sm:p-5 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-900 block font-bold">Indeks Massa Tubuh</span>
            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
          </div>
          <p className="font-heading text-2xl lg:text-3xl font-extrabold text-emerald-900 mt-1">
            {fuzzy.imt.toFixed(1)} <span className="text-xs font-normal text-emerald-700">kg/m²</span>
          </p>
          <span
            className={`text-xs font-bold mt-1 block ${
              fuzzy.statusGizi.imtu === "Gizi Buruk" || fuzzy.statusGizi.imtu === "Gizi Kurang"
                ? "text-rose-700"
                : fuzzy.statusGizi.imtu === "Gizi Baik"
                ? "text-emerald-800"
                : "text-amber-800"
            }`}
          >
            {fuzzy.statusGizi.imtu} • BB/TB: {fuzzy.statusGizi.bbtb}
          </span>
        </div>

        {/* Card 4: LK */}
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <span className="text-xs text-slate-500 block font-medium">Lingkar Kepala</span>
          <p className="font-heading text-2xl lg:text-3xl font-extrabold text-slate-900 mt-1">
            {activeChild.headCircumference ?? "-"}{" "}
            {activeChild.headCircumference != null && (
              <span className="text-xs font-normal text-slate-500">cm</span>
            )}
          </p>
          <span className="text-xs text-emerald-700 font-medium mt-1 block">
            {activeChild.headCircumference != null ? "Data Ukur Terkini" : "Belum Diukur"}
          </span>
        </div>

        {/* Card 5: LiLA */}
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
          <span className="text-xs text-slate-500 block font-medium">Lingkar Lengan (LiLA)</span>
          <p className="font-heading text-2xl lg:text-3xl font-extrabold text-slate-900 mt-1">
            {activeChild.lila ?? "-"}{" "}
            {activeChild.lila != null && (
              <span className="text-xs font-normal text-slate-500">cm</span>
            )}
          </p>
          <span className="text-xs text-emerald-700 font-medium mt-1 block">
            {activeChild.lila != null ? "Data Ukur Terkini" : "Belum Diukur"}
          </span>
        </div>
      </div>

      {/* 6 Variabel Klasifikasi Fuzzy Antropometri & Status Gizi */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-600 text-[22px]">vital_signs</span>
            <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900">
              Hasil Analisis Status Gizi &amp; Pertumbuhan Balita (Fuzzy Logic)
            </h3>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/60 self-start sm:self-auto">
            Standar WHO &amp; Kemenkes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {/* 1. Panjang Badan */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Panjang Badan</span>
              <span className="text-xs text-slate-500">{activeChild.height} cm</span>
            </div>
            <NutritionBadge status={fuzzy.inputClassification.panjangBadan} />
          </div>

          {/* 2. Berat Badan */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Berat Badan</span>
              <span className="text-xs text-slate-500">{activeChild.weight} kg</span>
            </div>
            <NutritionBadge status={fuzzy.inputClassification.beratBadan} />
          </div>

          {/* 3. Status BB/TB */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Status BB/TB</span>
              <span className="text-xs text-slate-500">
                {activeChild.weight} kg / {activeChild.height} cm ({fuzzy.zScores.bbtb.toFixed(2)} SD)
              </span>
            </div>
            <NutritionBadge status={fuzzy.statusGizi.bbtb} />
          </div>

          {/* 4. Status PB/U */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Status PB/U</span>
              <span className="text-xs text-slate-500">Panjang Badan / Usia</span>
            </div>
            <NutritionBadge status={fuzzy.statusGizi.pbu} />
          </div>

          {/* 5. Status BB/U */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Status BB/U</span>
              <span className="text-xs text-slate-500">Berat Badan / Usia</span>
            </div>
            <NutritionBadge status={fuzzy.statusGizi.bbu} />
          </div>

          {/* 6. Status IMT/U */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Status IMT/U</span>
              <span className="text-xs text-slate-500">IMT / Usia (Wasting)</span>
            </div>
            <NutritionBadge status={fuzzy.statusGizi.imtu} />
          </div>
        </div>
      </div>

      {/* Curve Navigation Selector Tabs */}
      <div className="flex border-b border-slate-200 gap-2 sm:gap-4 overflow-x-auto pb-0.5">
        <button
          onClick={() => setActiveCurveTab("bbtb")}
          className={`pb-3 px-1 text-xs sm:text-sm font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeCurveTab === "bbtb"
              ? "border-emerald-600 text-emerald-800"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">accessibility_new</span>
          <span>Kurva BB/TB</span>
        </button>

        <button
          onClick={() => setActiveCurveTab("bb")}
          className={`pb-3 px-1 text-xs sm:text-sm font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeCurveTab === "bb"
              ? "border-emerald-600 text-emerald-800"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">monitor_weight</span>
          <span>Kurva BB/U</span>
        </button>

        <button
          onClick={() => setActiveCurveTab("tb")}
          className={`pb-3 px-1 text-xs sm:text-sm font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeCurveTab === "tb"
              ? "border-emerald-600 text-emerald-800"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">straighten</span>
          <span>Kurva PB/U</span>
        </button>

        <button
          onClick={() => setActiveCurveTab("imt")}
          className={`pb-3 px-1 text-xs sm:text-sm font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeCurveTab === "imt"
              ? "border-emerald-600 text-emerald-800"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">query_stats</span>
          <span>Kurva IMT/U</span>
        </button>
      </div>

      {/* Tab Content Display */}
      <FuzzyGrowthChart
        child={activeChild}
        exams={exams}
        metric={
          activeCurveTab === "bbtb"
            ? "bbtb"
            : activeCurveTab === "imt"
            ? "imt"
            : activeCurveTab === "tb"
            ? "pb"
            : "bb"
        }
        role="parent"
      />
    </div>
  );
}
