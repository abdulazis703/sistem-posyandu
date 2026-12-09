"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { calculateDetailedAge } from "@/lib/ageHelper";
import { useTumbuhKu } from "@/context/TumbuhKuContext";
import { Parent } from "@/lib/mockData";
import { getParentAccountsList, uploadChildProfilePhoto } from "@/lib/supabase/dataService";
import { analyzeGrowthFuzzy } from "@/utils/fuzzyNutrition";
import { NutritionBadge } from "@/components/ui/badge";

export default function TambahBalitaPage() {
  const router = useRouter();
  const { parents: contextParents, addChildWithFamily, showToast } = useTumbuhKu();

  // Daftar akun orang tua terdaftar dari public.users (role='parent') + parent_profiles
  const [fetchedParents, setFetchedParents] = useState<Parent[] | null>(null);
  const [loadingParents, setLoadingParents] = useState(true);
  const [selectedParentId, setSelectedParentId] = useState("");
  const [parentQuery, setParentQuery] = useState("");
  const [parentDropdownOpen, setParentDropdownOpen] = useState(false);
  const parentComboboxRef = useRef<HTMLDivElement>(null);
  const [renderNowMs] = useState(() => Date.now());

  const [childName, setChildName] = useState("");
  const [nik, setNik] = useState("");
  const [birthDate, setBirthDate] = useState("2023-04-12");
  const [gender, setGender] = useState<"L" | "P">("L");
  const [posyandu, setPosyandu] = useState("Posyandu Melati 04 (RW 04, Kel. Sukamaju)");
  const [birthWeight, setBirthWeight] = useState("3.2");
  const [birthHeight, setBirthHeight] = useState("49.5");
  const [isPrematur, setIsPrematur] = useState(false);
  const [gestationalWeeks, setGestationalWeeks] = useState(36);

  // Relasi Orang Tua (otomatis terisi dari parent_profiles akun terpilih, tetap dapat dilengkapi/diubah)
  const [motherName, setMotherName] = useState("");
  const [motherNik, setMotherNik] = useState("");
  const [motherPhone, setMotherPhone] = useState("");
  const [parentAddress, setParentAddress] = useState("");

  const [fatherName, setFatherName] = useState("");
  const [fatherNik, setFatherNik] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");

  // Hubungan Keluarga & Pihak yang Bertanggung Jawab / Pengasuh
  const [caregiverName, setCaregiverName] = useState("");
  const [caregiverRelation, setCaregiverRelation] = useState("Nenek");
  const [caregiverPhone, setCaregiverPhone] = useState("");

  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Foto Profil Balita (Opsional, JPG/PNG/WebP maks. 2 MB)
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setPhotoError("Format foto harus JPG, PNG, atau WebP.");
      if (photoInputRef.current) photoInputRef.current.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setPhotoError("Ukuran foto maksimal 2 MB.");
      if (photoInputRef.current) photoInputRef.current.value = "";
      return;
    }

    if (photoPreview && photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    if (photoPreview && photoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(null);
    setPhotoPreview(null);
    setPhotoError(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  useEffect(() => {
    let mounted = true;
    getParentAccountsList()
      .then((rows) => {
        if (!mounted) return;
        setFetchedParents(rows);
      })
      .catch(() => {
        if (mounted) setFetchedParents([]);
      })
      .finally(() => {
        if (mounted) setLoadingParents(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const registeredParents = useMemo(
    () => (fetchedParents && fetchedParents.length > 0 ? fetchedParents : contextParents),
    [fetchedParents, contextParents]
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        parentComboboxRef.current &&
        !parentComboboxRef.current.contains(event.target as Node)
      ) {
        setParentDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedParent = useMemo(
    () => registeredParents.find((p) => p.id === selectedParentId) || null,
    [registeredParents, selectedParentId]
  );

  const filteredParents = useMemo(() => {
    const q = parentQuery.trim().toLowerCase();
    if (!q) return registeredParents;
    return registeredParents.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.nik.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
    );
  }, [registeredParents, parentQuery]);

  const handleSelectParentAccount = (parent: Parent) => {
    setSelectedParentId(parent.id);
    setParentQuery(`${parent.name}${parent.email && parent.email !== "-" ? ` (${parent.email})` : ""}`);
    setParentDropdownOpen(false);
    setFormError(null);

    const cleanNik = parent.nik && parent.nik !== "-" ? parent.nik : "";
    const cleanPhone = parent.phone && parent.phone !== "-" ? parent.phone : "";
    const cleanAddress = parent.address && parent.address !== "-" ? parent.address : "";

    const isFather =
      parent.parentRole === "Ayah" ||
      parent.roleInFamily === "Ayah" ||
      parent.roleInFamily === "Bapak Kandung";

    if (isFather) {
      // Akun pendaftar berperan sebagai Ayah -> masuk ke Data Bapak / Ayah, Data Ibu siap diisi
      setFatherName(parent.name);
      setFatherNik(cleanNik);
      setFatherPhone(cleanPhone);
      setMotherName(parent.spouseName || "");
      setMotherNik(parent.spouseNik || "");
      setMotherPhone(parent.spousePhone || "");
    } else {
      // Akun pendaftar berperan sebagai Ibu (atau default) -> masuk ke Data Ibu, Data Bapak dari pasangan jika ada
      setMotherName(parent.name);
      setMotherNik(cleanNik);
      setMotherPhone(cleanPhone);
      setFatherName(parent.spouseName || "");
      setFatherNik(parent.spouseNik || "");
      setFatherPhone(parent.spousePhone || "");
    }
    setParentAddress(cleanAddress);
  };

  const handleClearParentAccount = () => {
    setSelectedParentId("");
    setParentQuery("");
    setMotherName("");
    setMotherNik("");
    setMotherPhone("");
    setParentAddress("");
    setFatherName("");
    setFatherNik("");
    setFatherPhone("");
    setParentDropdownOpen(true);
  };

  // Perhitungan umur otomatis secara presisi (Tahun, Bulan, Hari)
  const computedAge = calculateDetailedAge(birthDate);

  const numWeight = parseFloat(birthWeight) || 0;
  const numHeight = parseFloat(birthHeight) || 0;
  const decimalAgeMonths = (() => {
    const bDate = new Date(birthDate);
    if (isNaN(bDate.getTime())) return 0;
    const diffMs = renderNowMs - bDate.getTime();
    return Math.max(0, Math.min(60, Number((diffMs / (1000 * 60 * 60 * 24 * 30.4375)).toFixed(1))));
  })();

  const initialFuzzy =
    numWeight > 0 && numHeight > 0
      ? analyzeGrowthFuzzy({
          ageMonths: decimalAgeMonths,
          gender,
          weightKg: numWeight,
          heightCm: numHeight,
        })
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedParentId) {
      setFormError("Akun Orang Tua Terdaftar wajib dipilih terlebih dahulu agar balita tertaut ke akun orang tua.");
      return;
    }
    if (!childName.trim()) {
      setFormError("Nama Lengkap Balita wajib diisi.");
      return;
    }
    if (!nik.trim() || nik.trim().length < 10) {
      setFormError("NIK Balita wajib diisi minimal 10 digit angka.");
      return;
    }
    if (!birthDate) {
      setFormError("Tanggal Lahir balita wajib diisi.");
      return;
    }
    if (!posyandu.trim()) {
      setFormError("Posyandu Binaan wajib dipilih.");
      return;
    }
    if (numWeight <= 0 || numHeight <= 0) {
      setFormError("Berat Lahir (BBL) dan Panjang Lahir (PBL) harus lebih besar dari 0.");
      return;
    }
    if (!motherName.trim() && !fatherName.trim()) {
      setFormError("Minimal salah satu nama Orang Tua (Ibu atau Bapak) wajib terisi.");
      return;
    }

    setLoading(true);
    try {
      let uploadedFotoUrl: string | null = null;
      if (photoFile) {
        const uploadRes = await uploadChildProfilePhoto(photoFile, nik.trim() || childName.trim());
        uploadedFotoUrl = uploadRes.publicUrl;
        if (uploadRes.warning) {
          showToast(uploadRes.warning, "info");
        }
      }

      const res = await addChildWithFamily({
        parentId: selectedParentId,
        childName: childName.trim(),
        nik: nik.trim(),
        birthDate,
        ageMonths: computedAge.totalMonths,
        gender,
        posyandu,
        birthWeightKg: numWeight,
        birthHeightCm: numHeight,
        isPrematur,
        gestationalAgeWeeks: isPrematur ? gestationalWeeks : 40,
        motherName: motherName.trim(),
        motherNik: motherNik.trim(),
        motherPhone: motherPhone.trim(),
        fatherName: fatherName.trim(),
        fatherNik: fatherNik.trim(),
        fatherPhone: fatherPhone.trim(),
        caregiverName: caregiverName.trim(),
        caregiverRelation,
        caregiverPhone: caregiverPhone.trim(),
        fotoUrl: uploadedFotoUrl,
      });

      if (!res.success) {
        setFormError(res.error || "Gagal menyimpan data balita.");
        showToast(res.error || "Gagal menyimpan data balita.", "error");
        return;
      }

      setSuccess(true);
      showToast("Data balita berhasil disimpan & ditautkan ke akun orang tua", "success");
      router.push("/staff/balita");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan data balita.";
      setFormError(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6 max-w-[1280px] mx-auto w-full">
      {/* Top Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/staff/balita" className="hover:text-emerald-700 flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">child_care</span>
            <span>Data Balita</span>
          </Link>
          <span>/</span>
          <span className="text-emerald-800 font-semibold">Tambah Balita Baru</span>
        </div>
        <Link
          href="/staff/balita"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200/90 hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-emerald-700 transition-colors shadow-xs"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Kembali ke Data Balita</span>
        </Link>
      </div>

      {/* Title Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200">
            <span className="material-symbols-outlined text-[28px]">person_add</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-heading text-xl lg:text-2xl font-bold text-slate-900 tracking-tight">
                Tambah Data Balita &amp; Hubungan Keluarga
              </h1>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-medium border border-emerald-200/60">
                Formulir e-KMS
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Daftarkan identitas balita baru dan tautkan langsung ke akun Orang Tua terdaftar agar otomatis muncul di portal keluarga.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200/70 shrink-0">
          <div className="text-right">
            <span className="text-xs text-slate-500 block">Wilayah Tugas</span>
            <span className="text-xs font-bold text-emerald-700">Melati 01 s/d 04</span>
          </div>
          <div className="w-2 h-7 rounded-full bg-emerald-600"></div>
        </div>
      </div>

      {formError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-900">
          <span className="material-symbols-outlined text-[22px] text-rose-600 shrink-0">error</span>
          <p className="text-xs font-medium">{formError}</p>
        </div>
      )}

      {success && (
        <div className="p-4 bg-[#dcfce7] border border-[#86efac] rounded-xl flex items-center gap-3 text-[#14532d] animate-in fade-in">
          <span className="material-symbols-outlined text-[24px]">check_circle</span>
          <div>
            <p className="font-bold text-sm">Balita berhasil didaftarkan!</p>
            <p className="text-xs">
              Data terhubung ke akun <strong>{selectedParent?.name || motherName || fatherName}</strong> serta sinkron ke sistem e-PPGBM.
            </p>
          </div>
        </div>
      )}

      {/* Two Column Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Identitas Balita */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="bg-white rounded-2xl p-6 border border-[#e2ebe5] shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#f1f5f9]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#15803d] text-[20px]">badge</span>
                <h3 className="font-heading text-sm font-bold text-[#0b1c30]">
                  Identitas &amp; Data Pribadi Balita
                </h3>
              </div>
              <span className="text-[11px] bg-[#f8f9ff] px-2 py-0.5 rounded text-[#6f7a6e]">
                Bagian 1 dari 2
              </span>
            </div>

            {/* Area Unggah Foto Profil Balita (Opsional) */}
            <div className="p-4 rounded-2xl bg-[#f8f9ff] border border-dashed border-[#cbd5e1] flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center overflow-hidden shrink-0">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Pratinjau Foto Balita"
                    className="w-20 h-20 object-cover"
                  />
                ) : (
                  <span className="font-heading font-bold text-2xl">
                    {childName.trim() ? childName.trim().slice(0, 2).toUpperCase() : "📷"}
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div>
                  <label className="block text-xs font-bold text-[#0b1c30]">
                    Foto Profil Balita <span className="text-[#6f7a6e] font-normal">(Opsional)</span>
                  </label>
                  <p className="text-[11px] text-[#6f7a6e] mt-0.5">
                    Format JPG, PNG, atau WebP • Maksimal 2 MB. Foto akan tampil di profil Petugas &amp; Orang Tua.
                  </p>
                </div>

                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="px-3.5 py-1.5 bg-white hover:bg-emerald-50 text-[#15803d] border border-emerald-200 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <span className="material-symbols-outlined text-[16px]">add_a_photo</span>
                    <span>{photoPreview ? "Ganti Foto" : "Pilih Foto"}</span>
                  </button>

                  {photoPreview && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                      <span>Hapus Pratinjau</span>
                    </button>
                  )}
                </div>

                {photoError && (
                  <p className="text-[11px] font-semibold text-rose-600">{photoError}</p>
                )}
              </div>
            </div>

            {/* Nama Lengkap */}
            <div>
              <label className="block text-xs font-semibold text-[#0b1c30] mb-1">
                Nama Lengkap Balita <span className="text-[#ba1a1a]">*</span>
              </label>
              <input
                type="text"
                required
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="Contoh: Muhammad Rayhan Al-Ghifari"
                className="w-full h-11 px-3.5 bg-[#f8f9ff] border border-[#cbd5e1] rounded-xl text-base sm:text-xs text-[#0b1c30] focus:ring-2 focus:ring-[#15803d] focus:outline-none"
              />
            </div>

            {/* NIK */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#0b1c30]">
                  NIK Balita (16 Digit) <span className="text-[#ba1a1a]">*</span>
                </label>
                <span className="text-[11px] text-[#6f7a6e]">Bisa gunakan no. KK jika belum ada NIK</span>
              </div>
              <input
                type="text"
                required
                maxLength={16}
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))}
                placeholder="Contoh: 320129482934021"
                className="w-full h-11 px-3.5 bg-[#f8f9ff] border border-[#cbd5e1] rounded-xl text-base sm:text-xs text-[#0b1c30] font-mono focus:ring-2 focus:ring-[#15803d] focus:outline-none"
              />
            </div>

            {/* Tanggal Lahir & Perhitungan Umur Otomatis */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0b1c30] mb-1">
                    Tanggal Lahir <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full h-11 px-3.5 bg-[#f8f9ff] border border-[#cbd5e1] rounded-xl text-base sm:text-xs text-[#0b1c30] focus:ring-2 focus:ring-[#15803d] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0b1c30] mb-1">
                    Jenis Kelamin <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-[#f8f9ff] rounded-xl border border-[#cbd5e1] h-11 items-center">
                    <button
                      type="button"
                      onClick={() => setGender("L")}
                      className={`h-9 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                        gender === "L"
                          ? "bg-[#15803d] text-white shadow-sm"
                          : "text-[#6f7a6e] hover:text-[#0b1c30]"
                      }`}
                    >
                      <span>👦 Laki-laki</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("P")}
                      className={`h-9 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                        gender === "P"
                          ? "bg-[#15803d] text-white shadow-sm"
                          : "text-[#6f7a6e] hover:text-[#0b1c30]"
                      }`}
                    >
                      <span>👧 Perempuan</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Banner Perhitungan Umur Otomatis (Tahun, Bulan, Hari) */}
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-emerald-700">schedule</span>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Umur Dihitung Otomatis:</span>
                    <strong className="text-emerald-950 font-bold text-sm">
                      {computedAge.textLong}
                    </strong>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-white text-emerald-800 font-bold border border-emerald-200/80 shadow-2xs">
                  {computedAge.totalMonths} Bulan
                </span>
              </div>
            </div>

            {/* Posyandu Binaan */}
            <div>
              <label className="block text-xs font-semibold text-[#0b1c30] mb-1">
                Posyandu Binaan <span className="text-[#ba1a1a]">*</span>
              </label>
              <select
                value={posyandu}
                onChange={(e) => setPosyandu(e.target.value)}
                className="w-full h-11 px-3.5 bg-[#f8f9ff] border border-[#cbd5e1] rounded-xl text-base sm:text-xs text-[#0b1c30] focus:ring-2 focus:ring-[#15803d] focus:outline-none cursor-pointer"
              >
                <option>Posyandu Melati 01 (RW 01, Kel. Sukamaju)</option>
                <option>Posyandu Melati 02 (RW 02, Kel. Sukamaju)</option>
                <option>Posyandu Melati 03 (RW 03, Kel. Sukamaju)</option>
                <option>Posyandu Melati 04 (RW 04, Kel. Sukamaju)</option>
              </select>
            </div>

            {/* Berat & Panjang Lahir */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] mb-1">
                  Berat Lahir (BBL) *
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={birthWeight}
                    onChange={(e) => setBirthWeight(e.target.value)}
                    placeholder="3.2"
                    className="w-full h-11 pl-3.5 pr-12 bg-[#f8f9ff] border border-[#cbd5e1] rounded-xl text-base sm:text-xs text-[#0b1c30] focus:ring-2 focus:ring-[#15803d] focus:outline-none"
                  />
                  <span className="absolute right-3 text-xs text-[#6f7a6e] font-semibold">
                    kg
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0b1c30] mb-1">
                  Panjang Lahir (PBL) *
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={birthHeight}
                    onChange={(e) => setBirthHeight(e.target.value)}
                    placeholder="49.5"
                    className="w-full h-11 pl-3.5 pr-12 bg-[#f8f9ff] border border-[#cbd5e1] rounded-xl text-base sm:text-xs text-[#0b1c30] focus:ring-2 focus:ring-[#15803d] focus:outline-none"
                  />
                  <span className="absolute right-3 text-xs text-[#6f7a6e] font-semibold">
                    cm
                  </span>
                </div>
              </div>
            </div>

            {/* Prematur Checkbox */}
            <div className="p-3 bg-[#eff4ff] rounded-xl border border-[#becabc]/30 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrematur}
                  onChange={(e) => setIsPrematur(e.target.checked)}
                  className="rounded text-[#15803d] focus:ring-[#15803d]"
                />
                <span className="text-xs font-semibold text-[#0b1c30]">
                  Lahir Prematur (&lt; 37 minggu usia gestasi)
                </span>
              </label>

              {isPrematur && (
                <div className="pl-6 pt-1">
                  <label className="block text-[11px] font-semibold text-[#3f493f] mb-1">
                    Usia Kandungan Saat Lahir (Minggu):
                  </label>
                  <input
                    type="number"
                    min={24}
                    max={36}
                    value={gestationalWeeks}
                    onChange={(e) => setGestationalWeeks(Number(e.target.value))}
                    className="w-32 h-9 px-3 bg-white border border-[#cbd5e1] rounded-lg text-base sm:text-xs"
                  />
                  <span className="text-[10px] text-[#6f7a6e] block mt-1">
                    Koreksi usia (Corrected Age) akan otomatis disesuaikan untuk analisis pertumbuhan.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Pilih Akun Orang Tua Terdaftar & Detail Keluarga */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-white rounded-2xl p-6 border border-[#e2ebe5] shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#15803d] text-[20px]">wc</span>
                <h3 className="font-heading text-sm font-bold text-[#0b1c30]">
                  Relasi Dua Orang Tua (Ibu &amp; Bapak)
                </h3>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                Wajib Terhubung
              </span>
            </div>

            {/* Pemilih Akun Orang Tua Terdaftar */}
            <div ref={parentComboboxRef} className="relative space-y-2">
              <label className="block text-xs font-bold text-slate-900">
                Pilih Akun Orang Tua Terdaftar <span className="text-[#ba1a1a]">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-emerald-700 text-[18px] pointer-events-none">
                  person_search
                </span>
                <input
                  type="text"
                  value={parentQuery}
                  onFocus={() => setParentDropdownOpen(true)}
                  onChange={(e) => {
                    setParentQuery(e.target.value);
                    setParentDropdownOpen(true);
                    if (selectedParentId) {
                      setSelectedParentId("");
                    }
                  }}
                  placeholder={
                    loadingParents
                      ? "Memuat daftar akun orang tua..."
                      : "Cari nama, email akun, atau NIK orang tua..."
                  }
                  className="w-full h-11 pl-9 pr-16 bg-emerald-50/40 border border-emerald-300 rounded-xl text-base sm:text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
                <div className="absolute right-2 flex items-center gap-1">
                  {(parentQuery || selectedParentId) && (
                    <button
                      type="button"
                      onClick={handleClearParentAccount}
                      title="Ganti akun orang tua"
                      className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setParentDropdownOpen((prev) => !prev)}
                    aria-label="Toggle daftar akun orang tua"
                    className="w-7 h-7 rounded-lg text-slate-500 hover:text-emerald-700 flex items-center justify-center cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {parentDropdownOpen ? "expand_less" : "expand_more"}
                    </span>
                  </button>
                </div>
              </div>

              {parentDropdownOpen && (
                <div className="absolute z-30 left-0 right-0 mt-1 bg-white rounded-xl border border-emerald-200 shadow-xl max-h-64 overflow-y-auto divide-y divide-slate-100 p-1.5">
                  {loadingParents ? (
                    <div className="py-4 px-3 text-center text-xs text-slate-500">
                      Mengambil akun orang tua terdaftar...
                    </div>
                  ) : filteredParents.length === 0 ? (
                    <div className="py-4 px-3 text-center text-xs text-slate-500">
                      Akun orang tua tidak ditemukan. Pastikan orang tua sudah mendaftar akun terlebih dahulu.
                    </div>
                  ) : (
                    filteredParents.map((p) => {
                      const isChosen = p.id === selectedParentId;
                      const roleBadge =
                        p.parentRole ||
                        (p.roleInFamily === "Bapak Kandung" || p.roleInFamily === "Ayah"
                          ? "Ayah"
                          : p.roleInFamily === "Ibu Kandung" || p.roleInFamily === "Ibu"
                          ? "Ibu"
                          : null);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectParentAccount(p)}
                          className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                            isChosen ? "bg-emerald-50 text-emerald-950" : "hover:bg-slate-50 text-slate-800"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                              {roleBadge && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                                  {roleBadge}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-emerald-800 font-medium truncate">
                              {p.email && p.email !== "-" ? p.email : "Email tidak tersedia"}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              NIK: {p.nik || "-"} • HP: {p.phone || "-"}
                            </p>
                          </div>
                          {isChosen && (
                            <span className="material-symbols-outlined text-[18px] text-emerald-600 shrink-0 mt-0.5">
                              check_circle
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {selectedParent ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-emerald-700">verified_user</span>
                      Akun Tertaut: {selectedParent.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                      {selectedParent.parentRole ||
                        (selectedParent.roleInFamily === "Bapak Kandung" ||
                        selectedParent.roleInFamily === "Ayah"
                          ? "Ayah"
                          : "Terhubung")}
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-800 truncate">
                    Email: <strong>{selectedParent.email}</strong>
                  </p>
                  {parentAddress && (
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      Alamat: {parentAddress}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1.5">
                  Pilih akun orang tua terdaftar agar <code className="font-mono">parent_id</code> terisi otomatis dan data balita tampil di akun orang tua tersebut.
                </p>
              )}
            </div>

            {/* Data Ibu Kandung */}
            <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-2.5 text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                Data Ibu Kandung {(selectedParent?.parentRole === "Ayah" || selectedParent?.roleInFamily === "Bapak Kandung" || selectedParent?.roleInFamily === "Ayah") ? "(Lengkapi jika belum terdata)" : ""}:
              </span>
              <input
                type="text"
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                placeholder="Nama Lengkap Ibu"
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={16}
                  value={motherNik}
                  onChange={(e) => setMotherNik(e.target.value.replace(/\D/g, ""))}
                  placeholder="NIK Ibu (16 Digit)"
                  className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs font-mono"
                />
                <input
                  type="tel"
                  value={motherPhone}
                  onChange={(e) => setMotherPhone(e.target.value)}
                  placeholder="No. WA Ibu"
                  className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs"
                />
              </div>
              <input
                type="text"
                value={parentAddress}
                onChange={(e) => setParentAddress(e.target.value)}
                placeholder="Alamat Domisili Keluarga"
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs"
              />
            </div>

            {/* Data Bapak / Ayah */}
            <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-2.5 text-xs">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                Data Bapak / Ayah {(selectedParent?.parentRole === "Ayah" || selectedParent?.roleInFamily === "Bapak Kandung" || selectedParent?.roleInFamily === "Ayah") ? "(Terisi Otomatis dari Akun Ayah)" : "(Opsional / Lengkapi bila belum terdata)"}:
              </span>
              <input
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="Nama Lengkap Bapak / Pasangan"
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={16}
                  value={fatherNik}
                  onChange={(e) => setFatherNik(e.target.value.replace(/\D/g, ""))}
                  placeholder="NIK Bapak (16 Digit)"
                  className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs font-mono"
                />
                <input
                  type="tel"
                  value={fatherPhone}
                  onChange={(e) => setFatherPhone(e.target.value)}
                  placeholder="No. WA Bapak"
                  className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs"
                />
              </div>
            </div>

            {/* Hubungan Keluarga Lain / Pihak Pengasuh Bertanggung Jawab */}
            <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/70 space-y-2.5 text-xs">
              <span className="font-bold text-amber-900 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-amber-700">supervisor_account</span>
                Pihak Lain yang Bertanggung Jawab / Pengasuh:
              </span>
              <p className="text-[11px] text-amber-800">
                Wali, baby sitter, ibu asuh, ibu tiri, bibi, paman, atau nenek yang sering mengantar balita ke Posyandu.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={caregiverRelation}
                  onChange={(e) => setCaregiverRelation(e.target.value)}
                  className="w-full h-10 px-2.5 bg-white border border-amber-200 rounded-lg text-base sm:text-xs cursor-pointer"
                >
                  <option value="Nenek">Nenek</option>
                  <option value="Kakek">Kakek</option>
                  <option value="Bibi">Bibi</option>
                  <option value="Paman">Paman</option>
                  <option value="Baby Sitter">Baby Sitter / Pengasuh</option>
                  <option value="Ibu Asuh">Ibu Asuh</option>
                  <option value="Ibu Tiri">Ibu Tiri</option>
                  <option value="Bapak Tiri">Bapak Tiri</option>
                  <option value="Wali">Wali</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
                <input
                  type="text"
                  value={caregiverName}
                  onChange={(e) => setCaregiverName(e.target.value)}
                  placeholder="Nama Pengasuh / Wali"
                  className="w-full h-10 px-3 bg-white border border-amber-200 rounded-lg text-base sm:text-xs"
                />
              </div>
              <input
                type="tel"
                value={caregiverPhone}
                onChange={(e) => setCaregiverPhone(e.target.value)}
                placeholder="No. HP / WA Pengasuh / Pengantar"
                className="w-full h-10 px-3 bg-white border border-amber-200 rounded-lg text-base sm:text-xs"
              />
            </div>

            {/* Preview Status Gizi Awal (Fuzzy Logic) */}
            {initialFuzzy && (
              <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200/70 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950">Estimasi Status Awal (Fuzzy Logic)</span>
                  <span className="text-[11px] font-semibold text-emerald-800">{initialFuzzy.dominantAgeGroup}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <NutritionBadge status={initialFuzzy.statusGizi.pbu} />
                  <NutritionBadge status={initialFuzzy.statusGizi.bbu} />
                  <NutritionBadge status={initialFuzzy.statusGizi.imtu} />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || !selectedParentId}
                className="w-full h-11 bg-[#15803d] hover:bg-[#14532d] text-white font-semibold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">save</span>
                    <span>Simpan &amp; Hubungkan Dua Orang Tua</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
