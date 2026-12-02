"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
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
import { getCurrentUser, signOut } from "@/lib/supabase";
import { supabase } from "@/lib/supabase/client";
import { isSupabaseEnvConfigured } from "@/lib/localStore";

type AccordionSection = "akun" | "keamanan" | "switch" | null;

const emptySubscribe = () => () => {};

export default function ProfilPetugasPage() {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [openSection, setOpenSection] = useState<AccordionSection>(null);

  // Data akun kader
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState("Bidan Sri Wahyuni, A.Md.Keb");
  const [phone, setPhone] = useState("081234567890");
  const [email, setEmail] = useState("sri.wahyuni@puskesmas-sukamaju.go.id");
  const [position, setPosition] = useState("Bidan Pembina Wilayah Kel. Sukamaju");

  // Status feedback
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Keamanan / Kata Sandi
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Beralih Akun Admin Kader
  const [switchEmail, setSwitchEmail] = useState("");
  const [switchPassword, setSwitchPassword] = useState("");
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  // Modals
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadStaffProfile = async () => {
    try {
      const current = await getCurrentUser();
      if (!current) return;
      setUserId(current.id);
      setName(current.fullName || "Petugas Posyandu");
      setEmail(current.email || "");
      setPhone(current.phone || "");

      if (isSupabaseEnvConfigured()) {
        const { data: staffProf } = await supabase
          .from("staff_profiles")
          .select("full_name, position")
          .eq("user_id", current.id)
          .maybeSingle();
        if (staffProf?.full_name) setName(staffProf.full_name);
        if (staffProf?.position) setPosition(staffProf.position);
      }
    } catch {
      // Gunakan fallback default saat offline/demo
    }
  };

  useEffect(() => {
    let mounted = true;
    getCurrentUser()
      .then(async (current) => {
        if (!mounted || !current) return;
        setUserId(current.id);
        setName(current.fullName || "Petugas Posyandu");
        setEmail(current.email || "");
        setPhone(current.phone || "");

        if (isSupabaseEnvConfigured()) {
          const { data: staffProf } = await supabase
            .from("staff_profiles")
            .select("full_name, position")
            .eq("user_id", current.id)
            .maybeSingle();
          if (!mounted) return;
          if (staffProf?.full_name) setName(staffProf.full_name);
          if (staffProf?.position) setPosition(staffProf.position);
        }
      })
      .catch(() => {
        // Gunakan fallback default saat offline/demo
      });
    return () => {
      mounted = false;
    };
  }, []);

  const toggleSection = (section: Exclude<AccordionSection, null>) => {
    setOpenSection((prev) => (prev === section ? null : section));
    setFeedback(null);
    setSwitchError(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingProfile(true);

    try {
      if (isSupabaseEnvConfigured() && userId) {
        const { error: staffErr } = await supabase
          .from("staff_profiles")
          .update({ full_name: name.trim() })
          .eq("user_id", userId);
        if (staffErr) throw new Error(staffErr.message);

        if (phone.trim()) {
          const { error: userErr } = await supabase
            .from("users")
            .update({ phone: phone.trim() })
            .eq("id", userId);
          if (userErr) throw new Error(userErr.message);
        }
      }

      setFeedback({ type: "success", message: "Perubahan informasi akun berhasil disimpan!" });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Gagal menyimpan perubahan profil.",
      });
    } finally {
      setSavingProfile(false);
    }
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
      if (isSupabaseEnvConfigured() && userId) {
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
      setSwitchError("Email dan kata sandi Admin Kader wajib diisi.");
      return;
    }

    setSwitchingAccount(true);
    try {
      if (!isSupabaseEnvConfigured()) {
        setSwitchError("Fitur beralih akun memerlukan koneksi Supabase Auth aktif.");
        return;
      }

      // 1. Pre-check ke public.users bila RLS mengizinkan agar sesi aktif tidak terputus jika target bukan Admin Kader
      const { data: preCheckUser } = await supabase
        .from("users")
        .select("id, email, role, is_active")
        .eq("email", normalizedEmail)
        .maybeSingle();

      if (preCheckUser) {
        if (preCheckUser.role === "parent") {
          setSwitchError(
            "Akses ditolak. Email tersebut terdaftar sebagai akun Orang Tua, bukan Admin Kader. Hanya email yang terdaftar sebagai Admin Kader yang memiliki hak akses masuk."
          );
          return;
        }
        if ((preCheckUser.role !== "staff" && preCheckUser.role !== "admin") || !preCheckUser.is_active) {
          setSwitchError(
            "Akses ditolak. Akun tersebut tidak terdaftar aktif sebagai Admin Kader."
          );
          return;
        }
      }

      // 2. Autentikasi akun target
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: switchPassword,
      });

      if (authError || !authData.user) {
        setSwitchError(
          authError?.message ||
            "Gagal masuk. Pastikan email terdaftar aktif sebagai Admin Kader dan kata sandi benar."
        );
        return;
      }

      // 3. Validasi akses ketat langsung ke public.users pasca autentikasi
      const { data: verifiedUser, error: verifyError } = await supabase
        .from("users")
        .select("id, email, role, is_active")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (
        verifyError ||
        !verifiedUser ||
        (verifiedUser.role !== "staff" && verifiedUser.role !== "admin") ||
        verifiedUser.is_active !== true
      ) {
        await signOut();
        setSwitchError(
          verifiedUser?.role === "parent"
            ? "Akses ditolak! Email tersebut terdaftar dengan role Orang Tua (parent). Sesi dibatalkan karena hanya Admin Kader yang memiliki hak akses masuk."
            : "Akses ditolak! Akun tidak terdaftar sebagai Admin Kader aktif. Sesi dibatalkan."
        );
        return;
      }

      // 4. Berhasil beralih ke akun Admin Kader baru
      setSwitchEmail("");
      setSwitchPassword("");
      setOpenSection(null);
      await loadStaffProfile();
      setFeedback({
        type: "success",
        message: `Berhasil beralih ke akun Admin Kader (${verifiedUser.email}).`,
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
      if (isSupabaseEnvConfigured() && userId) {
        const { error } = await supabase
          .from("users")
          .update({ is_active: false })
          .eq("id", userId);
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
            ? `Gagal menonaktifkan akun kader: ${err.message}`
            : "Gagal menonaktifkan akun Admin Kader.",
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
      console.warn("Staff logout error:", err);
    } finally {
      router.push("/login");
    }
  };

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "PK";

  return (
    <div className="max-w-[780px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col gap-5">
      {/* Header */}
      <div>
        <h1 className="font-heading text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
          Profil Admin Kader
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Pilih menu pengaturan di bawah ini untuk mengelola informasi akun, keamanan, atau sesi masuk.
        </p>
      </div>

      {/* Ringkasan Identitas Kader */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-bold text-lg shrink-0 shadow-xs">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-base sm:text-lg font-bold text-slate-900 truncate">
            {name}
          </h2>
          <p className="text-xs text-emerald-700 font-semibold truncate">{position}</p>
          <p className="text-xs text-slate-500 truncate mt-0.5">{email}</p>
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
              <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-slate-100 space-y-5">
              <form onSubmit={handleSaveProfile} className="space-y-4 text-xs sm:text-sm">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Lengkap &amp; Gelar
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nomor WhatsApp / Kontak
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Email Resmi
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Jabatan &amp; Penugasan
                  </label>
                  <input
                    type="text"
                    disabled
                    value={position}
                    className="w-full h-11 px-3.5 bg-slate-100 border border-slate-200 rounded-xl text-base sm:text-sm text-slate-500 cursor-not-allowed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingProfile ? "Menyimpan..." : "Simpan Perubahan Profil"}
                </button>
              </form>

              {/* Hapus Akun Admin Kader */}
              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-rose-700">Zona Berbahaya</p>
                  <p className="text-[11px] text-slate-500">
                    Menonaktifkan atau menghapus akses akun Admin Kader ini dari sistem.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Hapus Akun Admin Kader</span>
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
                  Beralih ke akun Admin Kader terdaftar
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
                Masukkan kredensial akun <strong>Admin Kader / Petugas</strong> yang terdaftar aktif. Akun Orang Tua tidak diizinkan masuk melalui panel ini.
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
                    Email Admin Kader
                  </label>
                  <input
                    type="email"
                    required
                    value={switchEmail}
                    onChange={(e) => setSwitchEmail(e.target.value)}
                    placeholder="Contoh: bidan.sri@posyandu.id"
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
                      <span>Memverifikasi Akses Kader...</span>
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
                Keluar dari sesi Admin Kader pada perangkat ini
              </p>
            </div>
          </div>
          <span className="material-symbols-outlined text-[20px] text-rose-400 shrink-0">
            logout
          </span>
        </button>
      </div>

      {/* Modal Konfirmasi Hapus Akun Admin Kader (Transisi Buka & Tutup Halus) */}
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
            aria-labelledby="staff-delete-confirm-title"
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
                  id="staff-delete-confirm-title"
                  className="font-heading text-base font-bold text-slate-900"
                >
                  Hapus Akun Admin Kader?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Akun Admin Kader ini akan dinonaktifkan dari sistem dan Anda akan diarahkan kembali ke halaman masuk.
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
            aria-labelledby="staff-logout-confirm-title"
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
                  id="staff-logout-confirm-title"
                  className="font-heading text-base font-bold text-slate-900"
                >
                  Apakah yakin anda ingin keluar?
                </h3>
                <p className="text-xs text-slate-500">
                  Anda perlu masuk kembali untuk mengelola data Posyandu.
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
