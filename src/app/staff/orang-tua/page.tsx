"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Copy, UserPlus, X } from "lucide-react";
import { Parent } from "@/lib/mockData";
import { getParentAccountsList } from "@/lib/supabase/dataService";

const emptySubscribe = () => () => {};

export default function AkunOrangTuaPage() {
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get("search") || "";
  const [parents, setParents] = useState<Parent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchOverride, setSearchOverride] = useState<string | null>(null);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);

  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchOverride(null);
  }

  const search = searchOverride ?? urlSearch;

  useEffect(() => {
    let mounted = true;
    getParentAccountsList()
      .then((rows) => {
        if (mounted) setParents(rows);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [showAddModal, setShowAddModal] = useState(false);
  const [newParentName, setNewParentName] = useState("");
  const [newParentRole, setNewParentRole] = useState<"Ibu" | "Ayah">("Ibu");
  const [newPhone, setNewPhone] = useState("");
  const [newNik, setNewNik] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newPosyandu, setNewPosyandu] = useState("Posyandu Melati 01");
  const [modalError, setModalError] = useState<string | null>(null);
  const [guideReady, setGuideReady] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const filteredParents = parents.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.phone.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase()) ||
      p.nik.toLowerCase().includes(search.toLowerCase())
  );

  const openAddModal = () => {
    setModalError(null);
    setGuideReady(false);
    setCopiedLink(false);
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setModalError(null);
  };

  const handleAddParent = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!newParentName.trim()) {
      setModalError("Nama lengkap orang tua wajib diisi.");
      return;
    }
    if (!/^\d{16}$/.test(newNik.trim())) {
      setModalError("NIK orang tua harus terdiri dari tepat 16 digit angka.");
      return;
    }
    if (!newPhone.trim()) {
      setModalError("Nomor WhatsApp aktif wajib diisi.");
      return;
    }
    if (!newAddress.trim()) {
      setModalError("Alamat domisili wajib diisi.");
      return;
    }

    setGuideReady(true);
  };

  const handleCopyRegisterUrl = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/register`
        : "/register";
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleResetAndNew = () => {
    setNewParentName("");
    setNewParentRole("Ibu");
    setNewPhone("");
    setNewNik("");
    setNewAddress("");
    setNewPosyandu("Posyandu Melati 01");
    setModalError(null);
    setGuideReady(false);
  };

  return (
    <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-6 sm:gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-heading text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
              Akun Orang Tua &amp; Wali
            </h1>
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-medium border border-emerald-200/60">
              Terverifikasi
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Daftar akun orang tua balita yang terdaftar di database Posyandu ({loading ? "..." : `${parents.length} Akun`}).
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">person_add</span>
          <span>+ Tambah Akun Orang Tua</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
        <span className="material-symbols-outlined text-slate-400 text-[20px]">search</span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearchOverride(e.target.value)}
          placeholder="Cari berdasarkan nama orang tua, email, nomor HP, atau NIK..."
          className="w-full bg-transparent text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-slate-500 uppercase text-xs font-semibold border-b border-slate-100">
                <th className="py-3.5 px-5 align-middle whitespace-nowrap min-w-[220px]">Nama Orang Tua</th>
                <th className="py-3.5 px-4 align-middle whitespace-nowrap min-w-[210px]">Nomor WhatsApp &amp; Email</th>
                <th className="py-3.5 px-4 align-middle min-w-[180px]">Alamat Domisili</th>
                <th className="py-3.5 px-4 align-middle whitespace-nowrap min-w-[160px]">Posyandu</th>
                <th className="py-3.5 px-4 align-middle whitespace-nowrap min-w-[130px]">Jumlah Balita</th>
                <th className="py-3.5 px-5 align-middle whitespace-nowrap text-right min-w-[100px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 px-5 text-center text-xs text-slate-500">
                    Memuat data akun orang tua dari Supabase...
                  </td>
                </tr>
              ) : filteredParents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-5 text-center text-xs text-slate-500">
                    Tidak ada akun orang tua yang sesuai dengan pencarian.
                  </td>
                </tr>
              ) : (
                filteredParents.map((parent) => (
                  <tr key={parent.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 align-middle">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs shrink-0">
                          {parent.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/staff/orang-tua/${parent.id}`}
                            className="font-semibold text-slate-900 hover:text-emerald-700 transition-colors block truncate"
                          >
                            {parent.name}
                          </Link>
                          <span className="text-xs text-slate-500 block">
                            NIK: {parent.nik}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-middle text-slate-700 whitespace-nowrap">
                      <p className="font-medium text-slate-900">{parent.phone}</p>
                      <span className="text-xs text-slate-500">{parent.email}</span>
                    </td>
                    <td className="py-3.5 px-4 align-middle text-slate-600 max-w-xs truncate text-sm">
                      {parent.address}
                    </td>
                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full font-medium text-xs border border-slate-200 inline-block">
                        {parent.posyandu}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium text-xs border ${
                          parent.childrenCount > 0
                            ? "bg-emerald-100 text-emerald-800 border-emerald-200/60"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">child_care</span>
                        <span>{parent.childrenCount} Balita</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-5 align-middle whitespace-nowrap text-right">
                      <Link
                        href={`/staff/orang-tua/${parent.id}`}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <span>Detail</span>
                        <span className="material-symbols-outlined text-[14px]">visibility</span>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Akun Orang Tua (Portal + Transisi Halus Buka & Tutup) */}
      {isClient &&
        createPortal(
          <div
            aria-hidden={!showAddModal}
            className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-200 ease-out ${
              showAddModal
                ? "opacity-100 visible pointer-events-auto"
                : "opacity-0 invisible pointer-events-none"
            }`}
          >
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
              onClick={closeAddModal}
            />

            {/* Modal Card */}
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-parent-modal-title"
              onClick={(e) => e.stopPropagation()}
              className={`relative z-10 w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white rounded-2xl p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 transition-all duration-200 ease-out ${
                showAddModal
                  ? "opacity-100 scale-100 translate-y-0"
                  : "opacity-0 scale-95 translate-y-2"
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3
                      id="add-parent-modal-title"
                      className="font-heading text-base font-bold text-slate-900"
                    >
                      Pendaftaran Akun Orang Tua Baru
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Siapkan biodata &amp; tautan pendaftaran mandiri orang tua
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeAddModal}
                  aria-label="Tutup modal"
                  className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {guideReady ? (
                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/80 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-900">
                      <span className="material-symbols-outlined text-[20px] text-emerald-700">
                        check_circle
                      </span>
                      <span>Data Calon Akun Siap Didaftarkan</span>
                    </div>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      Agar akun terhubung langsung dengan autentikasi &amp; kata sandi pribadi orang tua tanpa memutus sesi petugas, arahkan <strong>{newParentName}</strong> ({newParentRole}) untuk menyelesaikan pendaftaran di halaman <code className="font-mono font-bold">/register</code>.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Nama ({newParentRole}):</span>
                      <span className="font-semibold text-slate-900 text-right">{newParentName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">NIK (16 Digit):</span>
                      <span className="font-mono font-semibold text-slate-900">{newNik}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">No. WhatsApp:</span>
                      <span className="font-semibold text-slate-900">{newPhone}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Posyandu:</span>
                      <span className="font-semibold text-emerald-800">{newPosyandu}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyRegisterUrl}
                      className="flex-1 h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedLink ? "Tautan Tersalin!" : "Salin Tautan /register"}</span>
                    </button>
                    <Link
                      href="/register"
                      className="h-11 px-4 rounded-xl bg-white hover:bg-slate-50 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center justify-center transition-colors"
                    >
                      Buka /register
                    </Link>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={handleResetAndNew}
                      className="text-xs font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer"
                    >
                      ← Ubah Data / Tambah Lain
                    </button>
                    <button
                      type="button"
                      onClick={closeAddModal}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleAddParent} className="space-y-4 text-xs sm:text-sm">
                  {modalError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-rose-600 shrink-0">
                        error
                      </span>
                      <span>{modalError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Peran Orang Tua *
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setNewParentRole("Ibu")}
                        className={`h-10 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          newParentRole === "Ibu"
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        Ibu
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewParentRole("Ayah")}
                        className={`h-10 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          newParentRole === "Ayah"
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        Ayah
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Lengkap Ibu / Ayah *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={
                        newParentRole === "Ayah" ? "Contoh: Abdul Azis" : "Contoh: Rina Melati"
                      }
                      value={newParentName}
                      onChange={(e) => setNewParentName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        NIK Orang Tua *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={16}
                        placeholder="16 Digit NIK KTP"
                        value={newNik}
                        onChange={(e) => setNewNik(e.target.value.replace(/\D/g, ""))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm font-mono text-slate-900 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nomor WhatsApp Aktif *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="0812xxxxxxxx"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Alamat Domisili *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="RT / RW, Jalan, Kelurahan"
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Posyandu Wilayah *
                    </label>
                    <select
                      value={newPosyandu}
                      onChange={(e) => setNewPosyandu(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                    >
                      <option value="Posyandu Melati 01">Posyandu Melati 01</option>
                      <option value="Posyandu Melati 02">Posyandu Melati 02</option>
                      <option value="Posyandu Melati 03">Posyandu Melati 03</option>
                      <option value="Posyandu Melati 04">Posyandu Melati 04</option>
                    </select>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={closeAddModal}
                      className="h-10 px-4 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="h-10 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      Buat Panduan &amp; Tautan Daftar
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
