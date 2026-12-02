// src/lib/supabase/auth.ts
import { supabase } from "./client";
import { getDemoUser, isSupabaseEnvConfigured, setDemoUser } from "@/lib/localStore";

export interface UserProfile {
  id: string;
  email: string;
  phone?: string;
  role: "parent" | "staff" | "admin";
  parentRole?: "Ayah" | "Ibu";
  fullName: string;
  posyandu?: string;
  nik?: string;
  address?: string;
  createdAt?: string;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) throw error;

  const { data: userRecord } = await supabase
    .from("users")
    .select("id, email, phone, role")
    .eq("id", data.user.id)
    .maybeSingle();

  const role =
    (userRecord?.role as "parent" | "staff" | "admin") ||
    (data.user.user_metadata?.role as "parent" | "staff" | "admin") ||
    "parent";

  return {
    user: data.user,
    session: data.session,
    role,
  };
}

export async function signUpParent(params: {
  fullName: string;
  phone: string;
  email?: string;
  password: string;
  posyanduName?: string;
  nik?: string;
  parentRole?: "Ayah" | "Ibu";
}) {
  const finalEmail =
    params.email?.trim() ||
    `${params.phone.replace(/[^0-9]/g, "")}@posyandu.parent.local`;

  const resolvedParentRole: "Ayah" | "Ibu" = params.parentRole === "Ayah" ? "Ayah" : "Ibu";

  const { data, error } = await supabase.auth.signUp({
    email: finalEmail.toLowerCase(),
    password: params.password,
    options: {
      data: {
        role: "parent",
        parent_role: resolvedParentRole,
        full_name: params.fullName.trim(),
        phone: params.phone.trim(),
        posyandu: params.posyanduName,
        nik: params.nik?.trim(),
      },
    },
  });

  if (error) throw error;

  // Simpan parent_role ke public.parent_profiles bila sesi aktif & kolom tersedia
  if (data.user?.id && data.session) {
    try {
      const { data: existingProf } = await supabase
        .from("parent_profiles")
        .select("id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (existingProf) {
        const { error: updErr } = await supabase
          .from("parent_profiles")
          .update({
            full_name: params.fullName.trim(),
            nik: params.nik?.trim() || null,
            parent_role: resolvedParentRole,
          })
          .eq("user_id", data.user.id);
        if (updErr && updErr.message.toLowerCase().includes("parent_role")) {
          await supabase
            .from("parent_profiles")
            .update({
              full_name: params.fullName.trim(),
              nik: params.nik?.trim() || null,
            })
            .eq("user_id", data.user.id);
        }
      } else {
        const { error: insErr } = await supabase.from("parent_profiles").insert({
          user_id: data.user.id,
          full_name: params.fullName.trim(),
          nik: params.nik?.trim() || null,
          parent_role: resolvedParentRole,
        });
        if (insErr && insErr.message.toLowerCase().includes("parent_role")) {
          await supabase.from("parent_profiles").insert({
            user_id: data.user.id,
            full_name: params.fullName.trim(),
            nik: params.nik?.trim() || null,
          });
        }
      }
    } catch {
      // Tetap lanjut karena user_metadata sudah menyimpan parent_role
    }
  }

  return data;
}

export async function resetPassword(email: string) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    {
      redirectTo:
        typeof window !== "undefined" ? `${window.location.origin}/login` : undefined,
    }
  );
  if (error) throw error;
  return data;
}

export async function signOut() {
  setDemoUser(null);
  if (isSupabaseEnvConfigured()) {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    if (isSupabaseEnvConfigured()) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: userProfile } = await supabase
          .from("users")
          .select("id, email, phone, role, created_at")
          .eq("id", user.id)
          .maybeSingle();

        const role =
          (userProfile?.role as "parent" | "staff" | "admin") ||
          (user.user_metadata?.role as "parent" | "staff" | "admin") ||
          "parent";

        let dbFullName: string | undefined;
        let dbNik: string | undefined;
        let dbAddress: string | undefined;
        let dbCreatedAt: string | undefined;
        let dbParentRole: "Ayah" | "Ibu" | undefined;

        if (role === "parent") {
          let { data: parentProf, error: profErr } = await supabase
            .from("parent_profiles")
            .select("full_name, nik, address, parent_role, created_at")
            .eq("user_id", user.id)
            .maybeSingle();

          if (profErr && profErr.message.toLowerCase().includes("parent_role")) {
            const retry = await supabase
              .from("parent_profiles")
              .select("full_name, nik, address, created_at")
              .eq("user_id", user.id)
              .maybeSingle();
            parentProf = retry.data ? { ...retry.data, parent_role: undefined } : null;
            profErr = retry.error;
          }

          if (!profErr && parentProf) {
            dbFullName = parentProf.full_name;
            dbNik = parentProf.nik;
            dbAddress = parentProf.address;
            dbCreatedAt = parentProf.created_at || userProfile?.created_at;
            if (parentProf.parent_role === "Ayah" || parentProf.parent_role === "Ibu") {
              dbParentRole = parentProf.parent_role;
            }
          }
        } else {
          const { data: staffProf } = await supabase
            .from("staff_profiles")
            .select("full_name, created_at")
            .eq("user_id", user.id)
            .maybeSingle();
          dbFullName = staffProf?.full_name;
          dbCreatedAt = staffProf?.created_at || userProfile?.created_at;
        }

        const metaParentRole =
          user.user_metadata?.parent_role === "Ayah" || user.user_metadata?.parent_role === "Ibu"
            ? (user.user_metadata.parent_role as "Ayah" | "Ibu")
            : undefined;

        return {
          id: user.id,
          email: userProfile?.email || user.email || "",
          phone: userProfile?.phone || user.user_metadata?.phone,
          role,
          parentRole: dbParentRole || metaParentRole,
          fullName:
            dbFullName ||
            user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "Pengguna",
          posyandu: user.user_metadata?.posyandu || "Posyandu Melati 01 (RW 01)",
          nik: dbNik || user.user_metadata?.nik,
          address: dbAddress || "",
          createdAt: dbCreatedAt,
        };
      }
    }
  } catch {
    // fallback ke sesi demo lokal jika Supabase tidak aktif
  }

  return getDemoUser();
}
