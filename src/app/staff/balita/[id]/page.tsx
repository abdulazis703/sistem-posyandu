"use client";

import React, { useState, use, useEffect, useRef } from "react";
import Link from "next/link";
import { Child, ExamRecord } from "@/lib/mockData";
import {
  getChildById,
  getChildExamRecords,
  uploadChildProfilePhoto,
  updateChildProfilePhoto,
} from "@/lib/supabase/dataService";
import { NutritionBadge } from "@/components/ui/badge";
import { FuzzyGrowthChart } from "@/components/growth/FuzzyGrowthChart";
import MonthlyGrowthHistory from "@/components/growth/MonthlyGrowthHistory";
import { calculateDetailedAge } from "@/lib/ageHelper";
import { analyzeGrowthFuzzy } from "@/utils/fuzzyNutrition";

export default function DetailBalitaPetugasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const childId = resolvedParams?.id || "";

  const [child, setChild] = useState<Child | null>(null);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<"kurva" | "riwayat" | "rekomendasi">("kurva");
  const [staffCurveType, setStaffCurveType] = useState<"imt" | "tbu" | "bbu" | "bbtb">("bbtb");
  const [showEditModal, setShowEditModal] = useState(false);
  const [editNotes, setEditNotes] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handleQuickPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !child) return;
    setPhotoFeedback(null);

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoFeedback("Format foto harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoFeedback("Ukuran foto maksimal 2 MB.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const uploadRes = await uploadChildProfilePhoto(file, child.id);
      if (uploadRes.publicUrl) {
        const updateRes = await updateChildProfilePhoto(child.id, uploadRes.publicUrl);
        if (updateRes.success) {
          setChild({ ...child, fotoUrl: uploadRes.publicUrl });
          setPhotoFeedback(uploadRes.warning || "Foto profil berhasil diperbarui.");
        } else {
          setPhotoFeedback(updateRes.error || "Gagal menyimpan URL foto ke database.");
        }
      } else {
        setPhotoFeedback(uploadRes.warning || "Gagal mengunggah foto profil.");
      }
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = "";
    }
  };

  useEffect(() => {
    if (!childId) {
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    getChildById(childId)
      .then(async (foundChild) => {
        if (!mounted) return;
        setChild(foundChild);
        if (foundChild) {
          const examRows = await getChildExamRecords(foundChild.id, {
            name: foundChild.name,
            parentName: foundChild.parentName,
          });
          if (mounted) setExams(examRows);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [childId]);

  if (loading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[1440px] mx-auto w-full">
        <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center text-xs text-slate-500">
          Memuat data detail balita dari Supabase...
        </div>
      </div>
    );
  }

  if (!child) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[1440px] mx-auto w-full">
        <div className="bg-white rounded-2xl p-8 border border-slate-200/80 text-center space-y-3">
          <h1 className="font-heading text-lg font-bold text-slate-900">
            Data Balita Tidak Ditemukan
          </h1>
          <p className="text-xs text-slate-500">
            Data balita dengan ID tersebut tidak tersedia di database Supabase.
          </p>
          <div>
            <Link
              href="/staff/balita"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>Kembali ke Data Balita</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const fuzzy = analyzeGrowthFuzzy({
    ageMonths: child.ageMonths,
    gender: child.gender || "L",
    weightKg: child.weight,
    heightCm: child.height,
  });

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6 sm:gap-8 max-w-[1440px] mx-auto w-full">
      {/* Breadcrumb & Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/staff/balita" className="hover:text-emerald-700 flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">child_care</span>
            <span>Data Balita</span>
          </Link>
          <span>/</span>
          <span className="text-emerald-800 font-semibold">{child.name}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/staff/balita"
            className="px-3.5 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-xs transition-all flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Kembali</span>
          </Link>
          <Link
            href="/staff/pemeriksaan"
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">assignment_add</span>
            <span>+ Catat Pemeriksaan</span>
          </Link>
        </div>
      </div>

      {/* Child Profile Header Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="relative shrink-0 group">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-800 font-bold text-2xl flex items-center justify-center border border-emerald-200 overflow-hidden">
              {child.fotoUrl ? (
                <img
                  src={child.fotoUrl}
                  alt={child.name}
                  className="w-16 h-16 object-cover rounded-2xl"
                />
              ) : (
                child.name.slice(0, 2).toUpperCase()
              )}
            </div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleQuickPhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => photoInputRef.current?.click()}
              title="Ubah Foto Profil Balita"
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-white border border-slate-200 shadow-xs text-emerald-700 hover:bg-emerald-50 flex items-center justify-center cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">
                {uploadingPhoto ? "hourglass_top" : "photo_camera"}
              </span>
            </button>
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-heading text-xl lg:text-2xl font-bold text-slate-900">
                {child.name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                {child.gender === "L" ? "Laki-laki" : "Perempuan"}
              </span>
              <NutritionBadge status={fuzzy.statusGizi.pbu} />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-500">
              <span>NIK: <strong className="text-slate-800 font-semibold">{child.nik}</strong></span>
              <span>•</span>
              <span>
                Umur Presisi: <strong className="text-emerald-800 font-bold">{calculateDetailedAge(child.birthDate).textLong}</strong> ({child.ageMonths} Bulan)
              </span>
              <span>•</span>
              <span>Posyandu: <strong className="text-slate-800 font-semibold">{child.posyandu}</strong></span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-600">
              <span>Orang Tua / Wali: <strong className="text-slate-900">{child.motherName || child.parentName}</strong></span>
              {child.fatherName && (
                <>
                  <span>•</span>
                  <span>Bapak: <strong className="text-slate-900">{child.fatherName}</strong></span>
                </>
              )}
            </div>
            {photoFeedback && (
              <p className="text-[11px] font-medium text-emerald-700 mt-1.5">{photoFeedback}</p>
            )}
          </div>
        </div>
      </div>

      {/* 5 Biometric Metric Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl bg-white border border-[#e2ebe5] shadow-xs">
          <span className="text-xs text-[#6f7a6e] block">Berat Badan Terakhir</span>
          <p className="font-heading text-2xl font-extrabold text-[#0b1c30] mt-1">
            {child.weight} <span className="text-xs font-normal text-[#6f7a6e]">kg</span>
          </p>
          <span
            className={`text-xs font-semibold mt-0.5 block ${fuzzy.inputClassification.beratBadan === "Kurang"
                ? "text-rose-700"
                : fuzzy.inputClassification.beratBadan === "Lebih"
                  ? "text-amber-700"
                  : "text-[#15803d]"
              }`}
          >
            {fuzzy.statusGizi.bbu}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e2ebe5] shadow-xs">
          <span className="text-xs text-[#6f7a6e] block">Panjang / Tinggi Badan</span>
          <p className="font-heading text-2xl font-extrabold text-[#0b1c30] mt-1">
            {child.height} <span className="text-xs font-normal text-[#6f7a6e]">cm</span>
          </p>
          <span
            className={`text-xs font-semibold mt-0.5 block ${fuzzy.statusGizi.pbu === "Sangat Pendek" || fuzzy.statusGizi.pbu === "Pendek"
                ? "text-[#ba1a1a]"
                : "text-[#15803d]"
              }`}
          >
            PB/U: {fuzzy.statusGizi.pbu} ({fuzzy.zScores.pbu.toFixed(2)} SD)
          </span>
        </div>

        <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/90 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-950 block font-bold">Indeks Massa Tubuh (IMT)</span>
            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
          </div>
          <p className="font-heading text-2xl font-extrabold text-emerald-900 mt-1">
            {fuzzy.imt.toFixed(1)} <span className="text-xs font-normal text-emerald-700">kg/m²</span>
          </p>
          <span
            className={`text-xs font-bold mt-0.5 block ${fuzzy.statusGizi.imtu === "Gizi Buruk" || fuzzy.statusGizi.imtu === "Gizi Kurang"
                ? "text-rose-700"
                : fuzzy.statusGizi.imtu === "Gizi Baik"
                  ? "text-emerald-800"
                  : "text-amber-800"
              }`}
          >
            {fuzzy.statusGizi.imtu} • BB/TB: {fuzzy.statusGizi.bbtb}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e2ebe5] shadow-xs">
          <span className="text-xs text-[#6f7a6e] block">Lingkar Kepala</span>
          <p className="font-heading text-2xl font-extrabold text-[#0b1c30] mt-1">
            {child.headCircumference ?? "-"}{" "}
            {child.headCircumference != null && (
              <span className="text-xs font-normal text-[#6f7a6e]">cm</span>
            )}
          </p>
          <span className="text-xs text-[#15803d] font-semibold mt-0.5 block">
            {child.headCircumference != null ? "Data Ukur Terkini" : "Belum Diukur"}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e2ebe5] shadow-xs col-span-2 sm:col-span-1">
          <span className="text-xs text-[#6f7a6e] block">LiLA (Lingkar Lengan)</span>
          <p className="font-heading text-2xl font-extrabold text-[#0b1c30] mt-1">
            {child.lila ?? "-"}{" "}
            {child.lila != null && (
              <span className="text-xs font-normal text-[#6f7a6e]">cm</span>
            )}
          </p>
          <span className="text-xs text-[#15803d] font-semibold mt-0.5 block">
            {child.lila != null ? "Data Ukur Terkini" : "Belum Diukur"}
          </span>
        </div>
      </div>

      {/* 6 Variabel Klasifikasi Fuzzy Antropometri & Status Gizi */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-600 text-[22px]">vital_signs</span>
            <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900">
              Klasifikasi Antropometri &amp; Status Gizi Terpadu (Fuzzy Logic WHO/Kemenkes)
            </h3>
          </div>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/60 self-start sm:self-auto">
            Permenkes No. 2 Tahun 2020
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {/* 1. Panjang Badan */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Panjang Badan</span>
              <span className="text-xs text-slate-500">{child.height} cm</span>
            </div>
            <NutritionBadge status={fuzzy.inputClassification.panjangBadan} />
          </div>

          {/* 2. Berat Badan */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Berat Badan</span>
              <span className="text-xs text-slate-500">{child.weight} kg</span>
            </div>
            <NutritionBadge status={fuzzy.inputClassification.beratBadan} />
          </div>

          {/* 3. Status BB/TB */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Status BB/TB</span>
              <span className="text-xs text-slate-500">
                {child.weight} kg / {child.height} cm ({fuzzy.zScores.bbtb.toFixed(2)} SD)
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
              <span className="text-xs text-slate-500">IMT / Usia</span>
            </div>
            <NutritionBadge status={fuzzy.statusGizi.imtu} />
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-[#e2ebe5] gap-4 overflow-x-auto">
        <button
          onClick={() => setActiveTab("kurva")}
          className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${activeTab === "kurva"
            ? "border-[#15803d] text-[#15803d]"
            : "border-transparent text-[#6f7a6e] hover:text-[#0b1c30]"
            }`}
        >
          <span className="material-symbols-outlined text-[18px]">show_chart</span>
          <span>Kurva Pertumbuhan (Fuzzy Logic)</span>
        </button>

        <button
          onClick={() => setActiveTab("riwayat")}
          className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${activeTab === "riwayat"
            ? "border-[#15803d] text-[#15803d]"
            : "border-transparent text-[#6f7a6e] hover:text-[#0b1c30]"
            }`}
        >
          <span className="material-symbols-outlined text-[18px]">table_rows</span>
          <span>Tabel Riwayat Penimbangan</span>
        </button>

        <button
          onClick={() => setActiveTab("rekomendasi")}
          className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${activeTab === "rekomendasi"
            ? "border-[#15803d] text-[#15803d]"
            : "border-transparent text-[#6f7a6e] hover:text-[#0b1c30]"
            }`}
        >
          <span className="material-symbols-outlined text-[18px]">clinical_notes</span>
          <span>Diagnosis &amp; Intervensi Gizi</span>
        </button>
      </div>

      {/* Tab 1: Kurva Pertumbuhan */}
      {activeTab === "kurva" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 bg-[#f1f5f9] p-1.5 rounded-xl w-fit flex-wrap">
            <button
              onClick={() => setStaffCurveType("bbtb")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${staffCurveType === "bbtb"
                ? "bg-white text-[#15803d] shadow-xs"
                : "text-[#64748b] hover:text-[#0f172a]"
                }`}
            >
              <span className="material-symbols-outlined text-[16px]">accessibility_new</span>
              <span>Kurva BB/TB</span>
            </button>

            <button
              onClick={() => setStaffCurveType("bbu")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${staffCurveType === "bbu"
                ? "bg-white text-[#15803d] shadow-xs"
                : "text-[#64748b] hover:text-[#0f172a]"
                }`}
            >
              <span className="material-symbols-outlined text-[16px]">monitor_weight</span>
              <span>Kurva BB/U</span>
            </button>

            <button
              onClick={() => setStaffCurveType("tbu")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${staffCurveType === "tbu"
                ? "bg-white text-[#15803d] shadow-xs"
                : "text-[#64748b] hover:text-[#0f172a]"
                }`}
            >
              <span className="material-symbols-outlined text-[16px]">straighten</span>
              <span>Kurva PB/U</span>
            </button>

            <button
              onClick={() => setStaffCurveType("imt")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${staffCurveType === "imt"
                ? "bg-white text-[#15803d] shadow-xs"
                : "text-[#64748b] hover:text-[#0f172a]"
                }`}
            >
              <span className="material-symbols-outlined text-[16px]">query_stats</span>
              <span>Kurva IMT/U</span>
            </button>
          </div>

          <FuzzyGrowthChart
            child={child}
            exams={exams}
            metric={
              staffCurveType === "bbtb"
                ? "bbtb"
                : staffCurveType === "imt"
                  ? "imt"
                  : staffCurveType === "tbu"
                    ? "pb"
                    : "bb"
            }
            role="staff"
          />
        </div>
      )}

      {/* Tab 2: Tabel & Timeline Riwayat Penimbangan */}
      {activeTab === "riwayat" && (
        <MonthlyGrowthHistory exams={exams} child={child} />
      )}

      {/* Tab 3: Rekomendasi Klinis */}
      {activeTab === "rekomendasi" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-[#e2ebe5] shadow-sm space-y-4">
            <h3 className="font-heading text-sm font-bold text-[#0b1c30] flex items-center gap-2">
              <span className="material-symbols-outlined text-[#15803d] text-[20px]">medical_services</span>
              Evaluasi Medis &amp; Rekomendasi Gizi
            </h3>
            <p className="text-xs text-[#3f493f] leading-relaxed">
              {fuzzy.statusGizi.pbu === "Normal" && fuzzy.statusGizi.imtu === "Gizi Baik"
                ? "Pertumbuhan anak berada dalam rentang normal fuzzy. Pertahankan pemberian MP-ASI kaya zat besi dan protein hewani (telur, ikan, daging ayam)."
                : "Indikator pertumbuhan berada di luar rentang normal fuzzy. Disarankan evaluasi asupan protein hewani, PMT, dan pemantauan kader/bidan Posyandu."}
            </p>
            <div className="p-3 bg-[#f8f9ff] rounded-xl border border-[#e2ebe5] text-xs text-[#6f7a6e] space-y-1">
              <p><strong>Pemeriksaan Terakhir:</strong> {child.lastExamDate || "-"}</p>
              <p><strong>Fase Usia Fuzzy:</strong> {fuzzy.dominantAgeGroup}</p>
              <p><strong>Status Gizi:</strong> BB/TB {fuzzy.statusGizi.bbtb} • PB/U {fuzzy.statusGizi.pbu} • BB/U {fuzzy.statusGizi.bbu} • IMT/U {fuzzy.statusGizi.imtu}</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#e2ebe5] shadow-sm space-y-3">
            <h3 className="font-heading text-sm font-bold text-[#0b1c30] flex items-center gap-2">
              <span className="material-symbols-outlined text-[#15803d] text-[20px]">checklist</span>
              Rencana Tindak Lanjut (Next Steps)
            </h3>
            <ul className="space-y-2 text-xs text-[#3f493f]">
              <li className="flex items-center gap-2">
                <span className="text-[#15803d] font-bold">✓</span>
                Jadwalkan penimbangan ulang pada sesi Posyandu bulan berikutnya.
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#15803d] font-bold">✓</span>
                Pastikan pemantauan pemberian kapsul Vitamin A &amp; imunisasi sesuai usia.
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#15803d] font-bold">✓</span>
                Komunikasikan hasil pertumbuhan terbaru kepada orang tua/wali ({child.parentName}).
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Edit Data Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
          <div className="relative w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-[#e2ebe5] z-10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1f5f9]">
              <h3 className="font-heading text-base font-bold text-[#0b1c30]">
                Koreksi Data Pengukuran Balita
              </h3>
              <button onClick={() => setShowEditModal(false)} className="text-[#6f7a6e] hover:text-[#0b1c30]">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#0b1c30] mb-1">Alasan Koreksi (Audit Log) *</label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Contoh: Kesalahan input tinggi badan saat penimbangan ramai..."
                  className="w-full p-2.5 bg-[#f8f9ff] border border-[#cbd5e1] rounded-xl text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 bg-[#f8f9ff] border border-[#cbd5e1] rounded-xl text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  alert("Data koreksi berhasil disimpan ke riwayat audit.");
                  setShowEditModal(false);
                }}
                className="px-4 py-2 bg-[#15803d] hover:bg-[#14532d] text-white rounded-xl text-xs font-semibold"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
