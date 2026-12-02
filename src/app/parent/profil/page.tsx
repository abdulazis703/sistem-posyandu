"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  KeyRound,
  LogOut,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
} from "lucide-react";
import useChildrenData from "@/app/hooks/useChildrenData";
import { getCurrentUser, signOut, updateParentProfile, UserProfile } from "@/lib/supabase";
import { supabase } from "@/lib/supabase/client";
import { isSupabaseEnvConfigured } from "@/lib/localStore";
import { calculateDetailedAge } from "@/lib/ageHelper";
import { StuntingBadge } from "@/components/ui/badge";

type AccordionSection = "akun" | "keamanan" | "switch" | null;

const emptySubscribe = () => () => {};

export default function ProfilPenggunaPage() {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [openSection, setOpenSection] = useState<AccordionSection>(null);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Informasi Akun
  const [fullName, setFullName] = useState("");
  const [parentRole, setParentRole] = useState<"Ayah" | "Ibu">("Ibu");
  const [nik, setNik] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [posyandu, setPosyandu] = useState("");

  // Data Pasangan (opsional)
  const [spouseName, setSpouseName] = useState("");
  const [spouseNik, setSpouseNik] = useState("");
  const [spousePhone, setSpousePhone] = useState("");
  const [spouseRole, setSpouseRole] = useState("Pasangan / Wali");

  // Status feedback
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );
  const [saving, setSaving] = useState(false);

  // Keamanan / Kata Sandi
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Beralih Akun Orang Tua
  const [switchEmail, setSwitchEmail] = useState("");
  const [switchPassword, setSwitchPassword] = useState("");
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  // Modals
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const applyUserToState = (user: UserProfile | null) => {
    setCurrentUser(user);
    if (!user) return;
    setFullName(user.fullName || "");
    setParentRole(user.parentRole === "Ayah" ? "Ayah" : "Ibu");
    setNik(user.nik || "");
    setPhone(user.phone || "");
    setEmail(user.email || "");
    setAddress(user.address || "");
    setPosyandu(user.posyandu || "Posyandu Melati 01 (RW 01)");
  };

  useEffect(() => {
    let mounted = true;
    getCurrentUser()
      .then((user) => {
        if (!mounted) return;
        applyUserToState(user);
      })
      .finally(() => {
        if (mounted) setLoadingUser(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Auth-First Query Gating + Filter eksplisit parent_id
  const {
    children: myChildren,
    loading: loadingChildren,
    refresh: refreshChildren,
  } = useChildrenData({
    parentId: currentUser?.id ?? "",
    enabled: !loadingUser,
  });

  const isLoading = loadingUser || loadingChildren;

  const toggleSection = (section: Exclude<AccordionSection, null>) => {
    setOpenSection((prev) => (prev === section ? null : section));
    setFeedback(null);
    setSwitchError(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser?.id) return;

    setSaving(true);
    setFeedback(null);

    const res = await updateParentProfile(currentUser.id, {
      fullName,
      nik,
      phone,
      address,
      parentRole,
    });

    setSaving(false);
    if (!res.success) {
      setFeedback({
        type: "error",
        message: res.error || "Gagal menyimpan perubahan profil.",
      });
      return;
    }

    setFeedback({
      type: "success",
      message: "Data identitas akun orang tua berhasil disimpan ke sistem!",
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (newPassword.length < 8) {
      setFeedback({ type: "error", message: "Kata sandi baru minimal harus 8 karakter." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: "error", message: "Konfirmasi kata sandi baru tidak cocok!" });
      return;
    }

    setSavingPassword(true);
    try {
      if (isSupabaseEnvConfigured() && currentUser?.id) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw new Error(error.message);
      }

      setFeedback({ type: "success", message: "Kata sandi akun berhasil diperbarui!" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal memperbarui kata sandi.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSwitchAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSwitchError(null);
    setFeedback(null);

    const normalizedEmail = switchEmail.trim().toLowerCase();
    if (!normalizedEmail || !switchPassword) {
      setSwitchError("Email dan kata sandi Orang Tua wajib diisi.");
      return;
    }

    setSwitchingAccount(true);
    try {
      if (!isSupabaseEnvConfigured()) {
        setSwitchError("Fitur beralih akun memerlukan koneksi Supabase Auth aktif.");
        return;
      }

      // 1. Pre-check ke public.users bila RLS mengizinkan agar sesi aktif tidak putus bila email bukan Orang Tua
      const { data: preCheckUser } = await supabase
        .from("users")
        .select("id, email, role, is_active")
        .eq("email", normalizedEmail)
        .maybeSingle();

      if (preCheckUser) {
        if (preCheckUser.role === "staff" || preCheckUser.role === "admin") {
          setSwitchError(
            "Akses ditolak. Email tersebut terdaftar sebagai Admin Kader / Petugas. Hanya email terdaftar sebagai Orang Tua yang dapat masuk di portal ini."
          );
          return;
        }
        if (preCheckUser.role !== "parent" || !preCheckUser.is_active) {
          setSwitchError("Akses ditolak. Akun tersebut tidak terdaftar aktif sebagai Orang Tua.");
          return;
        }
      }

      // 2. Autentikasi akun Orang Tua target
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: switchPassword,
      });

      if (authError || !authData.user) {
        setSwitchError(
          authError?.message ||
            "Gagal masuk. Pastikan email terdaftar aktif sebagai Orang Tua dan kata sandi benar."
        );
        return;
      }

      // 3. Validasi ketat ke public.users pasca autentikasi
      const { data: verifiedUser, error: verifyError } = await supabase
        .from("users")
        .select("id, email, role, is_active")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (
        verifyError ||
        !verifiedUser ||
        verifiedUser.role !== "parent" ||
        verifiedUser.is_active !== true
      ) {
        await signOut();
        setSwitchError(
          verifiedUser?.role === "staff" || verifiedUser?.role === "admin"
            ? "Akses ditolak! Email tersebut terdaftar sebagai Admin Kader / Petugas. Sesi dibatalkan karena hanya akun Orang Tua yang dapat masuk di portal ini."
            : "Akses ditolak! Akun tidak terdaftar sebagai Orang Tua aktif. Sesi dibatalkan."
        );
        return;
      }

      // 4. Muat ulang profil & daftar balita akun baru
      const nextUser = await getCurrentUser();
      applyUserToState(nextUser);
      await refreshChildren();
      setSwitchEmail("");
      setSwitchPassword("");
      setOpenSection(null);
      setFeedback({
        type: "success",
        message: `Berhasil beralih ke akun Orang Tua (${verifiedUser.email}).`,
      });
      router.refresh();
    } catch (err) {
      setSwitchError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat beralih akun."
      );
    } finally {
      setSwitchingAccount(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      if (isSupabaseEnvConfigured() && currentUser?.id) {
        const { error } = await supabase
          .from("users")
          .update({ is_active: false })
          .eq("id", currentUser.id);
        if (error) {
          throw new Error(error.message);
        }
      }
      await signOut();
      setShowDeleteConfirm(false);
      router.push("/login");
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? `Gagal menonaktifkan akun orang tua: ${err.message}`
            : "Gagal menonaktifkan akun Orang Tua.",
      });
      setShowDeleteConfirm(false);
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleConfirmLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut();
    } catch (err) {
      console.warn("Parent logout error:", err);
    } finally {
      router.push("/login");
    }
  };

  const initials =
    fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") || "OT";

  return (
    <div className="max-w-[780px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-5">
      {/* Header */}
      <div>
        <h1 className="font-heading text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
          Profil Orang Tua
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Pilih menu pengaturan di bawah ini untuk mengelola identitas keluarga, keamanan, atau sesi masuk.
        </p>
      </div>

      {/* Ringkasan Identitas Orang Tua */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-bold text-lg shrink-0 shadow-xs">
            {loadingUser ? "..." : initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900 truncate">
                {loadingUser ? "Memuat profil..." : fullName || "Orang Tua"}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200/70">
                {parentRole}
              </span>
            </div>
            <p className="text-xs text-emerald-700 font-semibold truncate">
              {myChildren[0]?.posyandu || posyandu || "Posyandu Melati 01 (RW 01)"}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">{email || "-"}</p>
          </div>
        </div>
        <div className="text-right shrink-0 hidden sm:block">
          <span className="text-[11px] text-slate-500 block">Balita Terhubung</span>
          <span className="font-heading text-base font-extrabold text-emerald-800">
            {isLoading ? "..." : `${myChildren.length} Anak`}
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-xs sm:text-sm font-medium shadow-xs ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200/80 text-emerald-900"
              : "bg-rose-50 border-rose-200/80 text-rose-900"
          }`}
        >
          <span
            className={`material-symbols-outlined text-[20px] shrink-0 ${
              feedback.type === "success" ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {feedback.type === "success" ? "check_circle" : "error"}
          </span>
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Daftar 4 Card Ringkas Interaktif */}
      <div className="flex flex-col gap-3">
        {/* CARD 1: Akun */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection("akun")}
            aria-expanded={openSection === "akun"}
            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                <UserCog className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-sm sm:text-base font-bold text-slate-900">
                  Akun
                </p>
                <p className="text-xs text-slate-500 truncate">Informasi Akun</p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ease-out ${
                openSection === "akun" ? "rotate-180 text-emerald-700" : ""
              }`}
            />
          </button>

          <div
            aria-hidden={openSection !== "akun"}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              openSection === "akun"
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100 space-y-6">
              {/* Daftar Balita Terhubung */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-emerald-600 text-[18px]">
                      family_restroom
                    </span>
                    Daftar Balita Terhubung ({isLoading ? "..." : myChildren.length})
                  </span>
                </div>

                {isLoading ? (
                  <p className="text-xs text-slate-500 py-2">Memuat daftar balita...</p>
                ) : myChildren.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                    Belum ada balita terhubung ke akun Anda. Kader akan menautkan data anak saat pendaftaran di Posyandu.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {myChildren.map((child) => {
                      const ageDetail = calculateDetailedAge(child.birthDate);
                      return (
                        <div
                          key={child.id}
                          className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between gap-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-heading font-bold text-xs sm:text-sm text-slate-900 truncate">
                                {child.name}
                              </h4>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                NIK: {child.nik} • {ageDetail.textLong}
                              </p>
                            </div>
                            <StuntingBadge status={child.stuntingStatus} />
                          </div>
                          <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Ukur: {child.lastExamDate}</span>
                            <Link
                              href="/parent/grafik"
                              className="font-bold text-emerald-700 hover:underline inline-flex items-center gap-0.5"
                            >
                              <span>Grafik KMS</span>
                              <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Form Informasi Akun Orang Tua & Data Pasangan */}
              <form onSubmit={handleSaveProfile} className="space-y-4 text-xs sm:text-sm">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap sesuai KTP"
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Peran Orang Tua (Ayah / Ibu)
                    </label>
                    <select
                      value={parentRole}
                      onChange={(e) =>
                        setParentRole(e.target.value === "Ayah" ? "Ayah" : "Ibu")
                      }
                      className="w-full h-11 px-3 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value="Ibu">Ibu</option>
                      <option value="Ayah">Ayah</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nomor Induk Kependudukan (NIK) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={nik}
                      onChange={(e) => setNik(e.target.value.replace(/\D/g, ""))}
                      placeholder="16 digit NIK sesuai KTP/KK"
                      className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      No. WhatsApp / HP
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="08xxxxxxxxxx"
                      className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Alamat Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      disabled
                      className="w-full h-11 px-3.5 bg-slate-100 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Alamat Domisili
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Masukkan alamat domisili lengkap"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Data Pasangan */}
                <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-3">
                  <span className="text-xs font-bold text-slate-800 block">
                    Data Pasangan (Opsional)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={spouseName}
                      onChange={(e) => setSpouseName(e.target.value)}
                      placeholder="Nama lengkap pasangan"
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <input
                      type="text"
                      maxLength={16}
                      value={spouseNik}
                      onChange={(e) => setSpouseNik(e.target.value.replace(/\D/g, ""))}
                      placeholder="NIK pasangan (16 digit)"
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={spouseRole}
                      onChange={(e) => setSpouseRole(e.target.value)}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value="Pasangan / Wali">Pasangan / Wali</option>
                      <option value="Bapak Kandung">Bapak Kandung</option>
                      <option value="Ibu Kandung">Ibu Kandung</option>
                      <option value="Wali">Wali</option>
                    </select>
                    <input
                      type="tel"
                      value={spousePhone}
                      onChange={(e) => setSpousePhone(e.target.value)}
                      placeholder="No. HP / WA pasangan"
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-base sm:text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving || loadingUser}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Menyimpan..." : "Simpan Perubahan Profil"}
                </button>
              </form>

              {/* Hapus Akun Orang Tua */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-rose-700">Zona Berbahaya</p>
                  <p className="text-[11px] text-slate-500">
                    Menonaktifkan atau menghapus akses akun Orang Tua ini dari sistem.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus Akun Orang Tua</span>
                </button>
              </div>
            </div>
            </div>
          </div>
        </div>

        {/* CARD 2: Keamanan */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection("keamanan")}
            aria-expanded={openSection === "keamanan"}
            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-sm sm:text-base font-bold text-slate-900">
                  Keamanan
                </p>
                <p className="text-xs text-slate-500 truncate">Kata Sandi, ubah kata sandi</p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ease-out ${
                openSection === "keamanan" ? "rotate-180 text-emerald-700" : ""
              }`}
            />
          </button>

          <div
            aria-hidden={openSection !== "keamanan"}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              openSection === "keamanan"
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100 space-y-4">
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-emerald-900 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Status Keamanan Kata Sandi</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                  Aktif Terlindungi
                </span>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4 text-xs sm:text-sm">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kata Sandi Saat Ini
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kata Sandi Baru
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Minimal 8 karakter"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Ketik ulang kata sandi baru"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingPassword ? "Memperbarui..." : "Simpan Kata Sandi Baru"}
                </button>
              </form>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 3: Beralih Akun */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => toggleSection("switch")}
            aria-expanded={openSection === "switch"}
            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-heading text-sm sm:text-base font-bold text-slate-900">
                  Beralih Akun
                </p>
                <p className="text-xs text-slate-500 truncate">
                  Beralih ke akun Orang Tua terdaftar
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ease-out ${
                openSection === "switch" ? "rotate-180 text-emerald-700" : ""
              }`}
            />
          </button>

          <div
            aria-hidden={openSection !== "switch"}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              openSection === "switch"
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100 space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Masukkan kredensial akun <strong>Orang Tua</strong> yang terdaftar aktif. Akun Petugas / Admin Kader tidak dapat masuk melalui portal ini.
              </p>

              {switchError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <span className="material-symbols-outlined text-[18px] text-rose-600 shrink-0">
                    gpp_bad
                  </span>
                  <span>{switchError}</span>
                </div>
              )}

              <form onSubmit={handleSwitchAccount} className="space-y-4 text-xs sm:text-sm">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Orang Tua
                  </label>
                  <input
                    type="email"
                    required
                    value={switchEmail}
                    onChange={(e) => setSwitchEmail(e.target.value)}
                    placeholder="Contoh: ibu.siti@example.com"
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kata Sandi
                  </label>
                  <input
                    type="password"
                    required
                    value={switchPassword}
                    onChange={(e) => setSwitchPassword(e.target.value)}
                    placeholder="Masukkan kata sandi akun..."
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={switchingAccount}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {switchingAccount ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Memverifikasi Akun Orang Tua...</span>
                    </>
                  ) : (
                    <span>Masuk &amp; Beralih Akun</span>
                  )}
                </button>
              </form>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 4: Sign Out */}
        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          className="w-full bg-white rounded-2xl p-4 sm:p-5 border border-rose-200/80 shadow-xs flex items-center justify-between gap-4 text-left hover:bg-rose-50/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-heading text-sm sm:text-base font-bold text-rose-700">
                Sign Out
              </p>
              <p className="text-xs text-slate-500 truncate">
                Keluar dari sesi Orang Tua pada perangkat ini
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-[20px] text-rose-400 shrink-0">
            logout
          </span>
        </button>
      </div>

      {/* Modal Konfirmasi Hapus Akun Orang Tua (Transisi Buka & Tutup Halus) */}
      {isClient &&
        createPortal(
          <div
            aria-hidden={!showDeleteConfirm}
            className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs transition-all duration-200 ease-out ${
              showDeleteConfirm
                ? "opacity-100 visible pointer-events-auto"
                : "opacity-0 invisible pointer-events-none"
            }`}
            onClick={() => !deletingAccount && setShowDeleteConfirm(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="parent-delete-confirm-title"
          >
            <div
              className={`relative w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-5 text-center transition-all duration-200 ease-out ${
                showDeleteConfirm
                  ? "opacity-100 scale-100 translate-y-0"
                  : "opacity-0 scale-95 translate-y-2"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3
                  id="parent-delete-confirm-title"
                  className="font-heading text-base font-bold text-slate-900"
                >
                  Hapus Akun Orang Tua?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Akun Orang Tua ini akan dinonaktifkan dari sistem dan Anda akan diarahkan kembali ke halaman masuk.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deletingAccount}
                  className="h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteAccount}
                  disabled={deletingAccount}
                  className="h-11 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {deletingAccount ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Ya, Nonaktifkan</span>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Konfirmasi Sign Out (Transisi Buka & Tutup Halus) */}
      {isClient &&
        createPortal(
          <div
            aria-hidden={!showLogoutConfirm}
            className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs transition-all duration-200 ease-out ${
              showLogoutConfirm
                ? "opacity-100 visible pointer-events-auto"
                : "opacity-0 invisible pointer-events-none"
            }`}
            onClick={() => !loggingOut && setShowLogoutConfirm(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="parent-logout-confirm-title"
          >
            <div
              className={`relative w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-5 text-center transition-all duration-200 ease-out ${
                showLogoutConfirm
                  ? "opacity-100 scale-100 translate-y-0"
                  : "opacity-0 scale-95 translate-y-2"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center mx-auto">
                <LogOut className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3
                  id="parent-logout-confirm-title"
                  className="font-heading text-base font-bold text-slate-900"
                >
                  Apakah yakin anda ingin keluar?
                </h3>
                <p className="text-xs text-slate-500">
                  Anda perlu masuk kembali untuk melihat data pertumbuhan balita Anda.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowLogoutConfirm(false)}
                  disabled={loggingOut}
                  className="h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLogout}
                  disabled={loggingOut}
                  className="h-11 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loggingOut ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Ya, Keluar</span>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
