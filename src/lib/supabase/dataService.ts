import { supabase } from "./client";
import { mockAnnouncements, Child, Announcement, ExamRecord, Parent } from "@/lib/mockData";
import { analyzeGrowthFuzzy } from "@/utils/fuzzyNutrition";
import {
  addLocalChildWithFamily,
  addLocalExamRecord,
  buildChildAndFuzzy,
  computeRiskFlagFromFuzzy,
  CreateChildFamilyPayload,
  isSupabaseEnvConfigured,
  loadLocalChildren,
  loadLocalExams,
  loadLocalParents,
  normalizePosyanduName,
} from "@/lib/localStore";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_POSYANDU_ID = "11111111-1111-1111-1111-111111111111";

function extractSupabaseErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    const e = err as { message?: unknown; details?: unknown; hint?: unknown };
    const msg = typeof e.message === "string" ? e.message.trim() : "";
    const details = typeof e.details === "string" ? e.details.trim() : "";
    const hint = typeof e.hint === "string" ? e.hint.trim() : "";
    const combined = [msg, details, hint].filter(Boolean).join(" — ");
    if (combined) return combined;
  }
  return fallback;
}

export async function getActiveSupabaseUserId(): Promise<string | null> {
  if (!isSupabaseEnvConfigured()) return null;
  try {
    const { data } = await supabase.auth.getUser();
    return data.user?.id || null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Tipe data baris dari Supabase                                        */
/* ------------------------------------------------------------------ */

// Hasil penilaian gizi (tabel growth_assessments)
interface SupabaseAssessment {
  z_score_tb_u?: number;
  z_score_bb_u?: number;
  z_score_bb_tb?: number;
  stunting_status?: "Normal" | "Pendek (Stunted)" | "Sangat Pendek" | "Tinggi";
  wasting_status?: "Gizi Baik (Normal)" | "Gizi Kurang" | "Gizi Buruk" | "Berisiko Gizi Lebih";
  risk_flag?: "NORMAL" | "NOTICE" | "MODERATE_RISK" | "HIGH_RISK" | "CRITICAL";
}

// Hasil pengukuran (tabel growth_measurements)
interface SupabaseMeasurement {
  id?: string;
  child_id?: string;
  exam_date?: string;
  age_in_months?: number;
  weight_kg?: number;
  height_cm?: number;
  measurement_method?: "terlentang" | "berdiri";
  head_circumference_cm?: number;
  lila_cm?: number;
  notes?: string;
  photo_url?: string | null;
  status?: "validated" | "draft" | "corrected";
  recorded_by?: string;
  // Supabase bisa mengembalikan objek tunggal ATAU array, jadi dua-duanya diizinkan
  growth_assessments?: SupabaseAssessment | SupabaseAssessment[] | null;
}

// Satu baris balita (tabel children) beserta relasinya
interface SupabaseChildRow {
  id: string;
  child_name: string;
  nik?: string;
  gender: "L" | "P";
  birth_date: string;
  parent_id?: string;
  posyandu_id?: string;
  birth_weight_kg?: number;
  birth_height_cm?: number;
  is_prematur?: boolean;
  foto_url?: string | null;
  posyandus?: { name?: string } | null;
  growth_measurements?: SupabaseMeasurement[];
}

interface SupabaseParentProfileRow {
  user_id: string;
  full_name?: string;
  nik?: string;
  address?: string;
  parent_role?: string | null;
  created_at?: string;
}

interface SupabaseParentUserRow {
  id: string;
  email?: string;
  phone?: string;
  role: "parent" | "staff" | "admin";
  is_active?: boolean;
  created_at?: string;
}

interface SupabaseAnnouncementRow {
  id: string;
  title: string;
  category?: Announcement["category"];
  content: string;
  created_at?: string;
  event_date?: string | null;
  location?: string | null;
  published_by?: string | null;
  is_important?: boolean | null;
  is_published?: boolean | null;
}

function mapChildRow(
  item: SupabaseChildRow,
  parentNameMap: Map<string, string>
): Child {
  // Ambil pemeriksaan TERBARU berdasarkan exam_date
  const latestExam = [...(item.growth_measurements ?? [])].sort((a, b) =>
    (b.exam_date ?? "").localeCompare(a.exam_date ?? "")
  )[0];

  const rawAssess = latestExam?.growth_assessments;
  const latestAssess = Array.isArray(rawAssess) ? rawAssess[0] : rawAssess;

  const birthDate = new Date(item.birth_date);
  const now = new Date();
  const ageMonths = Math.max(
    0,
    (now.getFullYear() - birthDate.getFullYear()) * 12 + (now.getMonth() - birthDate.getMonth())
  );

  const parentId = item.parent_id ?? "";
  const resolvedParentName = parentNameMap.get(parentId) || "Orang Tua";
  const weight = latestExam?.weight_kg ?? item.birth_weight_kg ?? 0;
  const height = latestExam?.height_cm ?? item.birth_height_cm ?? 0;

  const fuzzy =
    weight > 0 && height > 0
      ? analyzeGrowthFuzzy({
          ageMonths: Math.max(0, Math.min(60, ageMonths)),
          gender: item.gender,
          weightKg: weight,
          heightCm: height,
        })
      : undefined;

  return {
    id: item.id,
    name: item.child_name,
    nik: item.nik || "-",
    gender: item.gender,
    birthDate: item.birth_date,
    ageMonths,
    parentName: resolvedParentName,
    parentId,
    posyandu: item.posyandus?.name || "Posyandu Melati 01",
    posyanduId: item.posyandu_id ?? "",
    lastExamDate: latestExam?.exam_date ?? item.birth_date,
    weight,
    height,
    headCircumference: latestExam?.head_circumference_cm,
    lila: latestExam?.lila_cm,
    zScoreTbU: latestAssess?.z_score_tb_u ?? 0,
    zScoreBbU: latestAssess?.z_score_bb_u ?? 0,
    zScoreBbTb: latestAssess?.z_score_bb_tb ?? 0,
    stuntingStatus: fuzzy ? fuzzy.statusGizi.pbu : latestAssess?.stunting_status || "Normal",
    wastingStatus: fuzzy ? fuzzy.statusGizi.imtu : latestAssess?.wasting_status || "Gizi Baik",
    bbuStatus: fuzzy ? fuzzy.statusGizi.bbu : "Berat Badan Normal",
    fuzzyResult: fuzzy,
    riskFlag: fuzzy ? computeRiskFlagFromFuzzy(fuzzy) : latestAssess?.risk_flag || "NORMAL",
    isPrematur: item.is_prematur,
    fotoUrl: item.foto_url ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Data balita                                                          */
/* ------------------------------------------------------------------ */

/**
 * Mengambil daftar data balita aktual dari Supabase (tabel public.children),
 * atau dari Local Store persisten saat berjalan dalam mode lokal/demo.
 */
export async function getChildrenList(options?: { parentId?: string }): Promise<Child[]> {
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    const local = loadLocalChildren();
    if (options?.parentId) {
      return local.filter((c) => c.parentId === options.parentId);
    }
    return local;
  }

  try {
    const buildChildrenQuery = (includeFotoUrl: boolean) => {
      const cols = `
        id,
        child_name,
        nik,
        gender,
        birth_date,
        parent_id,
        posyandu_id,
        birth_weight_kg,
        birth_height_cm,
        is_prematur${includeFotoUrl ? ",\n        foto_url" : ""},
        posyandus ( name ),
        growth_measurements (
          id,
          exam_date,
          weight_kg,
          height_cm,
          head_circumference_cm,
          lila_cm,
          growth_assessments (
            z_score_tb_u,
            z_score_bb_u,
            z_score_bb_tb,
            stunting_status,
            wasting_status,
            risk_flag
          )
        )
      `;
      let q = supabase
        .from("children")
        .select(cols)
        .order("created_at", { ascending: false });

      if (options?.parentId) {
        q = q.eq("parent_id", options.parentId);
      }
      return q;
    };

    const parentProfilesQuery = options?.parentId
      ? supabase
          .from("parent_profiles")
          .select("user_id, full_name")
          .eq("user_id", options.parentId)
      : supabase.from("parent_profiles").select("user_id, full_name");

    let [{ data, error }, { data: profilesData }] = await Promise.all([
      buildChildrenQuery(true),
      parentProfilesQuery,
    ]);

    if (error && error.message.toLowerCase().includes("foto_url")) {
      const retry = await buildChildrenQuery(false);
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      console.error("getChildrenList error:", error.message);
      return [];
    }

    const parentNameMap = new Map<string, string>();
    ((profilesData ?? []) as SupabaseParentProfileRow[]).forEach((prof) => {
      if (prof.user_id && prof.full_name) {
        parentNameMap.set(prof.user_id, prof.full_name);
      }
    });

    const rows = (data ?? []) as unknown as SupabaseChildRow[];
    return rows.map((item) => mapChildRow(item, parentNameMap));
  } catch (err) {
    console.error("getChildrenList error:", err);
    return [];
  }
}

/**
 * Mengambil 1 data balita berdasarkan ID dari Supabase.
 */
export async function getChildById(childId: string): Promise<Child | null> {
  if (!childId) return null;
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    return loadLocalChildren().find((c) => c.id === childId) || null;
  }

  try {
    const buildChildByIdQuery = (includeFotoUrl: boolean) =>
      supabase
        .from("children")
        .select(`
          id,
          child_name,
          nik,
          gender,
          birth_date,
          parent_id,
          posyandu_id,
          birth_weight_kg,
          birth_height_cm,
          is_prematur${includeFotoUrl ? ",\n          foto_url" : ""},
          posyandus ( name ),
          growth_measurements (
            id,
            exam_date,
            weight_kg,
            height_cm,
            head_circumference_cm,
            lila_cm,
            growth_assessments (
              z_score_tb_u,
              z_score_bb_u,
              z_score_bb_tb,
              stunting_status,
              wasting_status,
              risk_flag
            )
          )
        `)
        .eq("id", childId)
        .maybeSingle();

    let { data, error } = await buildChildByIdQuery(true);
    if (error && error.message.toLowerCase().includes("foto_url")) {
      const retry = await buildChildByIdQuery(false);
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      if (error) console.error("getChildById error:", error.message);
      return null;
    }

    const row = data as unknown as SupabaseChildRow;
    const parentNameMap = new Map<string, string>();
    if (row.parent_id) {
      const { data: prof } = await supabase
        .from("parent_profiles")
        .select("user_id, full_name")
        .eq("user_id", row.parent_id)
        .maybeSingle();
      if (prof?.user_id && prof.full_name) {
        parentNameMap.set(prof.user_id, prof.full_name);
      }
    }

    return mapChildRow(row, parentNameMap);
  } catch (err) {
    console.error("getChildById error:", err);
    return null;
  }
}

/**
 * Mengambil riwayat pemeriksaan aktual balita dari tabel growth_measurements & growth_assessments.
 */
export async function getChildExamRecords(
  childId: string,
  childMeta?: { name: string; parentName: string }
): Promise<ExamRecord[]> {
  if (!childId) return [];
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    return loadLocalExams()
      .filter((e) => e.childId === childId)
      .sort((a, b) => (b.examDate || "").localeCompare(a.examDate || ""));
  }

  try {
    const baseColumns = `
        id,
        child_id,
        exam_date,
        age_in_months,
        weight_kg,
        height_cm,
        measurement_method,
        head_circumference_cm,
        lila_cm,
        status,
        recorded_by,
        notes,
        growth_assessments (
          z_score_tb_u,
          z_score_bb_u,
          z_score_bb_tb,
          stunting_status,
          wasting_status,
          risk_flag
        )
    `;

    let { data, error } = await supabase
      .from("growth_measurements")
      .select(`${baseColumns}, photo_url`)
      .eq("child_id", childId)
      .order("exam_date", { ascending: false });

    // Null-safe fallback jika kolom photo_url belum ditambahkan ke tabel growth_measurements
    if (error && error.message.toLowerCase().includes("photo_url")) {
      const retry = await supabase
        .from("growth_measurements")
        .select(baseColumns)
        .eq("child_id", childId)
        .order("exam_date", { ascending: false });
      data = retry.data as typeof data;
      error = retry.error;
    }

    if (error) {
      console.error("getChildExamRecords error:", error.message);
      return [];
    }

    const rows = (data ?? []) as unknown as SupabaseMeasurement[];

    // Resolve staff names for recorded_by if accessible
    const recorderIds = Array.from(
      new Set(rows.map((r) => r.recorded_by).filter((id): id is string => Boolean(id)))
    );
    const staffNameMap = new Map<string, string>();
    if (recorderIds.length > 0) {
      const { data: staffRows } = await supabase
        .from("staff_profiles")
        .select("user_id, full_name")
        .in("user_id", recorderIds);
      (staffRows ?? []).forEach((s: { user_id: string; full_name: string }) => {
        if (s.user_id && s.full_name) staffNameMap.set(s.user_id, s.full_name);
      });
    }

    return rows.map((m, idx) => {
      const rawAssess = m.growth_assessments;
      const assess = Array.isArray(rawAssess) ? rawAssess[0] : rawAssess;

      return {
        id: m.id || `exam-${childId}-${idx}`,
        childId,
        childName: childMeta?.name || "Balita",
        examDate: m.exam_date || "",
        ageMonths: m.age_in_months ?? 0,
        weight: m.weight_kg ?? 0,
        height: m.height_cm ?? 0,
        headCircumference: m.head_circumference_cm ?? undefined,
        lila: m.lila_cm ?? undefined,
        method: m.measurement_method || "terlentang",
        recordedBy: (m.recorded_by && staffNameMap.get(m.recorded_by)) || "Petugas Posyandu",
        companionName: childMeta?.parentName || "Orang Tua",
        companionRelation: "Orang Tua / Wali",
        zScoreTbU: assess?.z_score_tb_u ?? 0,
        zScoreBbU: assess?.z_score_bb_u ?? 0,
        zScoreBbTb: assess?.z_score_bb_tb ?? 0,
        stuntingStatus: assess?.stunting_status || "Normal",
        wastingStatus: assess?.wasting_status || "Gizi Baik (Normal)",
        riskFlag: assess?.risk_flag || "NORMAL",
        notes: m.notes || undefined,
        photoUrl: m.photo_url ?? null,
        status: m.status === "draft" ? "draft" : "validated",
      };
    });
  } catch (err) {
    console.error("getChildExamRecords error:", err);
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Akun Orang Tua (untuk Portal Kader /staff/orang-tua)                 */
/* ------------------------------------------------------------------ */

/**
 * Mengambil seluruh akun orang tua aktual dari public.users (role = 'parent') + parent_profiles,
 * lalu menghitung jumlah balita masing-masing berdasarkan children.parent_id === user.id.
 */
export async function getParentAccountsList(): Promise<Parent[]> {
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    const parents = loadLocalParents();
    const children = loadLocalChildren();
    return parents.map((p) => {
      const owned = children.filter((c) => c.parentId === p.id);
      return {
        ...p,
        childrenCount: owned.length,
        children: owned.map((ch) => ({
          id: ch.id,
          name: ch.name,
          age: `${ch.ageMonths} Bulan`,
          status: ch.stuntingStatus,
          relation: "Anak Kandung",
        })),
      };
    });
  }

  try {
    const fetchProfiles = async () => {
      const res = await supabase
        .from("parent_profiles")
        .select("user_id, full_name, nik, address, parent_role, created_at");
      if (res.error && res.error.message.toLowerCase().includes("parent_role")) {
        return supabase
          .from("parent_profiles")
          .select("user_id, full_name, nik, address, created_at");
      }
      return res;
    };

    const [usersRes, profilesRes, childrenList] = await Promise.all([
      supabase
        .from("users")
        .select("id, email, phone, role, is_active, created_at")
        .eq("role", "parent")
        .order("created_at", { ascending: false }),
      fetchProfiles(),
      getChildrenList(),
    ]);

    if (usersRes.error) {
      console.error("getParentAccountsList error:", usersRes.error.message);
      return [];
    }

    const users = (usersRes.data ?? []) as SupabaseParentUserRow[];
    const profiles = (profilesRes.data ?? []) as SupabaseParentProfileRow[];
    const profileMap = new Map<string, SupabaseParentProfileRow>();
    profiles.forEach((p) => {
      if (p.user_id) profileMap.set(p.user_id, p);
    });

    return users.map((u) => {
      const prof = profileMap.get(u.id);
      const userChildren = childrenList.filter((c) => c.parentId === u.id);
      const displayName =
        prof?.full_name || u.email?.split("@")[0] || "Orang Tua";
      const mainPosyandu =
        userChildren[0]?.posyandu || "Posyandu Melati 01";
      const rawRole = (prof?.parent_role || "").trim().toLowerCase();
      const normalizedParentRole: "Ayah" | "Ibu" | undefined =
        rawRole === "ayah" || rawRole === "bapak" || rawRole === "bapak kandung"
          ? "Ayah"
          : rawRole === "ibu" || rawRole === "ibu kandung"
          ? "Ibu"
          : undefined;

      return {
        id: u.id,
        name: displayName,
        parentRole: normalizedParentRole,
        roleInFamily:
          normalizedParentRole === "Ayah"
            ? "Bapak Kandung"
            : normalizedParentRole === "Ibu"
            ? "Ibu Kandung"
            : "Wali",
        phone: u.phone || "-",
        email: u.email || "-",
        nik: prof?.nik || "-",
        address: prof?.address || "-",
        posyandu: mainPosyandu,
        childrenCount: userChildren.length,
        children: userChildren.map((ch) => ({
          id: ch.id,
          name: ch.name,
          age: `${ch.ageMonths} Bulan`,
          status: ch.stuntingStatus,
        })),
        joinDate: (prof?.created_at || u.created_at || "").split("T")[0] || "-",
      };
    });
  } catch (err) {
    console.error("getParentAccountsList error:", err);
    return [];
  }
}

/**
 * Mengambil detail 1 akun orang tua berdasarkan UUID user dari Supabase beserta daftar balitanya.
 */
export async function getParentAccountById(
  parentUserId: string
): Promise<{ parent: Parent | null; children: Child[] }> {
  if (!parentUserId) return { parent: null, children: [] };
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    const children = loadLocalChildren().filter((c) => c.parentId === parentUserId);
    const parentFound = loadLocalParents().find((p) => p.id === parentUserId) || null;
    if (!parentFound) return { parent: null, children: [] };
    return {
      parent: {
        ...parentFound,
        childrenCount: children.length,
        children: children.map((ch) => ({
          id: ch.id,
          name: ch.name,
          age: `${ch.ageMonths} Bulan`,
          status: ch.stuntingStatus,
          relation: "Anak Kandung",
        })),
      },
      children,
    };
  }

  try {
    const [userRes, profRes, childrenList] = await Promise.all([
      supabase
        .from("users")
        .select("id, email, phone, role, is_active, created_at")
        .eq("id", parentUserId)
        .maybeSingle(),
      supabase
        .from("parent_profiles")
        .select("user_id, full_name, nik, address, created_at")
        .eq("user_id", parentUserId)
        .maybeSingle(),
      getChildrenList({ parentId: parentUserId }),
    ]);

    if (userRes.error || !userRes.data) {
      if (userRes.error) console.error("getParentAccountById error:", userRes.error.message);
      return { parent: null, children: [] };
    }

    const u = userRes.data as SupabaseParentUserRow;
    const prof = profRes.data as SupabaseParentProfileRow | null;
    const displayName =
      prof?.full_name || u.email?.split("@")[0] || "Orang Tua";

    const parent: Parent = {
      id: u.id,
      name: displayName,
      roleInFamily: "Wali",
      phone: u.phone || "-",
      email: u.email || "-",
      nik: prof?.nik || "-",
      address: prof?.address || "-",
      posyandu: childrenList[0]?.posyandu || "Posyandu Melati 01",
      childrenCount: childrenList.length,
      children: childrenList.map((ch) => ({
        id: ch.id,
        name: ch.name,
        age: `${ch.ageMonths} Bulan`,
        status: ch.stuntingStatus,
      })),
      joinDate: (prof?.created_at || u.created_at || "").split("T")[0] || "-",
    };

    return { parent, children: childrenList };
  } catch (err) {
    console.error("getParentAccountById error:", err);
    return { parent: null, children: [] };
  }
}

/**
 * Memperbarui profil orang tua pada tabel parent_profiles & users.
 */
export async function updateParentProfile(
  userId: string,
  payload: {
    fullName: string;
    nik: string;
    phone: string;
    address: string;
    parentRole?: "Ayah" | "Ibu";
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data: existingProf } = await supabase
      .from("parent_profiles")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    const baseProfileData = {
      full_name: payload.fullName.trim(),
      nik: payload.nik.trim() || null,
      address: payload.address.trim() || null,
    };

    const profileDataWithRole = payload.parentRole
      ? { ...baseProfileData, parent_role: payload.parentRole }
      : baseProfileData;

    if (existingProf) {
      let { error: profErr } = await supabase
        .from("parent_profiles")
        .update(profileDataWithRole)
        .eq("user_id", userId);
      if (profErr && payload.parentRole && profErr.message.toLowerCase().includes("parent_role")) {
        const retry = await supabase
          .from("parent_profiles")
          .update(baseProfileData)
          .eq("user_id", userId);
        profErr = retry.error;
      }
      if (profErr) return { success: false, error: profErr.message };
    } else {
      let { error: insertErr } = await supabase
        .from("parent_profiles")
        .insert({
          user_id: userId,
          ...profileDataWithRole,
        });
      if (insertErr && payload.parentRole && insertErr.message.toLowerCase().includes("parent_role")) {
        const retry = await supabase
          .from("parent_profiles")
          .insert({
            user_id: userId,
            ...baseProfileData,
          });
        insertErr = retry.error;
      }
      if (insertErr) return { success: false, error: insertErr.message };
    }

    if (payload.phone.trim()) {
      const { error: userErr } = await supabase
        .from("users")
        .update({ phone: payload.phone.trim() })
        .eq("id", userId);
      if (userErr) return { success: false, error: userErr.message };
    }

    if (payload.parentRole) {
      await supabase.auth.updateUser({
        data: {
          parent_role: payload.parentRole,
          full_name: payload.fullName.trim(),
        },
      });
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan profil.",
    };
  }
}

/**
 * Menambahkan data balita baru beserta relasi dua orang tua & status gizi fuzzy awal.
 * Menyimpan langsung ke Supabase saat sesi aktif tersedia, atau ke Local Store persisten pada mode lokal/demo.
 */
export async function createChildWithFamily(
  payload: CreateChildFamilyPayload
): Promise<{ child: Child | null; mode: "supabase" | "local"; error?: string }> {
  const activeUserId = await getActiveSupabaseUserId();

  if (!activeUserId) {
    const localChild = addLocalChildWithFamily(payload);
    return { child: localChild, mode: "local" };
  }

  try {
    const cleanPosyandu = normalizePosyanduName(payload.posyandu);

    // 1. Resolve posyandu_id dari tabel posyandus
    let resolvedPosyanduId = payload.posyanduId && UUID_REGEX.test(payload.posyanduId)
      ? payload.posyanduId
      : DEFAULT_POSYANDU_ID;

    const { data: posyanduRows } = await supabase
      .from("posyandus")
      .select("id, name");

    if (posyanduRows && posyanduRows.length > 0) {
      const matched = posyanduRows.find(
        (p: { id: string; name: string }) =>
          p.name.trim().toLowerCase() === cleanPosyandu.toLowerCase() ||
          p.name.trim().toLowerCase().includes(cleanPosyandu.toLowerCase())
      );
      if (matched?.id) resolvedPosyanduId = matched.id;
    }

    // 2. Resolve parent_id dari parent_profiles jika sudah ada akun terdaftar
    let resolvedParentId: string | null =
      payload.parentId && UUID_REGEX.test(payload.parentId) ? payload.parentId : null;

    if (!resolvedParentId && (payload.motherNik || payload.motherName || payload.fatherNik)) {
      const { data: profRows } = await supabase
        .from("parent_profiles")
        .select("user_id, full_name, nik");
      const matchedProf = (profRows ?? []).find(
        (p: { user_id: string; full_name?: string; nik?: string }) =>
          (payload.motherNik && p.nik && p.nik === payload.motherNik.trim()) ||
          (payload.fatherNik && p.nik && p.nik === payload.fatherNik.trim()) ||
          (payload.motherName &&
            p.full_name &&
            p.full_name.trim().toLowerCase() === payload.motherName.trim().toLowerCase())
      );
      if (matchedProf?.user_id) {
        resolvedParentId = matchedProf.user_id;
      }
    }

    if (!resolvedParentId) {
      return {
        child: null,
        mode: "supabase",
        error: "Akun orang tua terdaftar wajib dipilih agar balita terhubung ke parent_id yang valid.",
      };
    }

    // 3. Insert ke tabel children (sertakan foto_url dengan fallback jika kolom belum ada)
    const baseChildInsert = {
      child_name: payload.childName.trim(),
      nik: payload.nik.trim() || null,
      birth_date: payload.birthDate,
      gender: payload.gender,
      parent_id: resolvedParentId,
      posyandu_id: resolvedPosyanduId,
      birth_weight_kg: Number.isFinite(payload.birthWeightKg) ? payload.birthWeightKg : null,
      birth_height_cm: Number.isFinite(payload.birthHeightCm) ? payload.birthHeightCm : null,
      is_prematur: payload.isPrematur ?? false,
      gestational_age_weeks: payload.gestationalAgeWeeks ?? 40,
    };

    let { data: insertedChild, error: insertError } = await supabase
      .from("children")
      .insert({
        ...baseChildInsert,
        foto_url: payload.fotoUrl ?? null,
      })
      .select()
      .single();

    if (insertError && insertError.message.toLowerCase().includes("foto_url")) {
      const retry = await supabase
        .from("children")
        .insert(baseChildInsert)
        .select()
        .single();
      insertedChild = retry.data;
      insertError = retry.error;
    }

    if (insertError || !insertedChild) {
      return {
        child: null,
        mode: "supabase",
        error: insertError
          ? extractSupabaseErrorMessage(insertError, "Gagal menyimpan data balita ke Supabase.")
          : "Gagal menyimpan data balita ke Supabase.",
      };
    }

    const { child, initialExam, fuzzy } = buildChildAndFuzzy({
      ...payload,
      id: insertedChild.id,
      parentId: resolvedParentId || "",
      posyandu: cleanPosyandu,
      posyanduId: resolvedPosyanduId,
      fotoUrl: insertedChild.foto_url ?? payload.fotoUrl ?? null,
    });

    // 4. Simpan pengukuran awal & hasil analisis fuzzy ke growth_measurements + growth_assessments
    if (payload.birthWeightKg > 0 && payload.birthHeightCm > 0) {
      const { data: ms, error: mErr } = await supabase
        .from("growth_measurements")
        .insert({
          child_id: insertedChild.id,
          posyandu_id: resolvedPosyanduId,
          exam_date: initialExam.examDate,
          age_in_months: Math.max(0, Math.round(payload.ageMonths)),
          weight_kg: payload.birthWeightKg,
          height_cm: payload.birthHeightCm,
          measurement_method: payload.ageMonths < 24 ? "terlentang" : "berdiri",
          recorded_by: activeUserId,
          notes: "Registrasi balita baru & pengukuran awal.",
          status: "validated",
        })
        .select("id")
        .single();

      if (!mErr && ms?.id) {
        await supabase.from("growth_assessments").insert({
          measurement_id: ms.id,
          z_score_tb_u: fuzzy.zScores.pbu,
          z_score_bb_u: fuzzy.zScores.bbu,
          z_score_bb_tb: fuzzy.zScores.bbtb,
          stunting_status: fuzzy.statusGizi.pbu,
          wasting_status: fuzzy.statusGizi.bbtb,
          risk_flag: child.riskFlag,
          action_advice:
            fuzzy.statusGizi.pbu === "Sangat Pendek" ||
            fuzzy.statusGizi.pbu === "Pendek" ||
            fuzzy.statusGizi.bbtb === "Gizi Buruk" ||
            fuzzy.statusGizi.bbtb === "Gizi Kurang"
              ? "Perlu pemantauan gizi & konsultasi kader Posyandu."
              : "Pertahankan pola makan seimbang dan penimbangan rutin bulanan.",
          algorithm_version: "FUZZY-WHO-2020",
        });
      }
    }

    return { child, mode: "supabase" };
  } catch (err) {
    return {
      child: null,
      mode: "supabase",
      error: err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan data balita.",
    };
  }
}

/**
 * Menambahkan data balita baru ke Supabase
 */
export async function createChildRecord(payload: {
  childName: string;
  nik?: string;
  birthDate: string;
  gender: "L" | "P";
  parentId: string;
  posyanduId: string;
  birthWeightKg?: number;
  birthHeightCm?: number;
  isPrematur?: boolean;
  gestationalAgeWeeks?: number;
}) {
  try {
    const { data, error } = await supabase
      .from("children")
      .insert({
        child_name: payload.childName,
        nik: payload.nik || null,
        birth_date: payload.birthDate,
        gender: payload.gender,
        parent_id: payload.parentId,
        posyandu_id: payload.posyanduId,
        birth_weight_kg: payload.birthWeightKg,
        birth_height_cm: payload.birthHeightCm,
        is_prematur: payload.isPrematur ?? false,
        gestational_age_weeks: payload.gestationalAgeWeeks ?? 40,
      })
      .select()
      .single();

    if (error) {
      console.warn("createChildRecord error:", error.message);
    }
    return data;
  } catch (err) {
    console.warn("createChildRecord catch error:", err);
    return null;
  }
}

/**
 * Mengunggah foto profil balita ke Supabase Storage (bucket: foto-balita).
 * Mendukung JPG, PNG, dan WebP (maks 2 MB).
 */
export async function uploadChildProfilePhoto(
  file: File | Blob,
  identifier = "balita"
): Promise<{ publicUrl: string | null; warning?: string }> {
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    // Mode lokal: simpan sebagai Data URL
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Gagal membaca file foto"));
        reader.readAsDataURL(file);
      });
      return { publicUrl: dataUrl || null };
    } catch {
      return { publicUrl: null };
    }
  }

  try {
    const ext =
      file instanceof File && file.name.includes(".")
        ? file.name.split(".").pop()?.toLowerCase() || "jpg"
        : "jpg";
    const safeId = identifier.replace(/[^a-zA-Z0-9_-]/g, "") || "balita";
    const filePath = `${safeId}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("foto-balita")
      .upload(filePath, file, {
        contentType: file.type || "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      const msg = uploadError.message || "Gagal mengunggah foto profil balita.";
      return {
        publicUrl: null,
        warning: msg.toLowerCase().includes("bucket")
          ? 'Bucket penyimpanan "foto-balita" belum tersedia di Supabase Storage. Data balita tetap disimpan tanpa foto.'
          : `Foto profil gagal diunggah (${msg}). Data balita tetap disimpan.`,
      };
    }

    const { data: urlData } = supabase.storage
      .from("foto-balita")
      .getPublicUrl(filePath);

    return { publicUrl: urlData?.publicUrl || null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Kesalahan jaringan saat unggah foto";
    return {
      publicUrl: null,
      warning: `Foto profil gagal diunggah (${msg}). Data balita tetap disimpan.`,
    };
  }
}

/**
 * Memperbarui kolom foto_url pada tabel children untuk balita tertentu.
 */
export async function updateChildProfilePhoto(
  childId: string,
  fotoUrl: string | null
): Promise<{ success: boolean; error?: string }> {
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    const all = loadLocalChildren();
    const updated = all.map((c) => (c.id === childId ? { ...c, fotoUrl } : c));
    try {
      localStorage.setItem("tumbuhku_local_children_v1", JSON.stringify(updated));
    } catch {
      // ignore
    }
    return { success: true };
  }

  try {
    const { error } = await supabase
      .from("children")
      .update({ foto_url: fotoUrl })
      .eq("id", childId);

    if (error) {
      return {
        success: false,
        error: extractSupabaseErrorMessage(error, "Gagal memperbarui foto profil balita."),
      };
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui foto profil balita.",
    };
  }
}

/**
 * Mengunggah foto pemeriksaan balita ke Supabase Storage (bucket: examination-photos).
 * Jika bucket belum tersedia / upload gagal, mengembalikan warning informatif tanpa melempar error
 * agar penyimpanan angka antropometri tetap berjalan.
 */
export async function uploadExaminationPhoto(
  childId: string,
  fileBlob: Blob
): Promise<{ publicUrl: string | null; warning?: string }> {
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    // Mode lokal: ubah menjadi Data URL agar pratinjau foto tetap tersimpan di localStorage
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Gagal membaca file foto"));
        reader.readAsDataURL(fileBlob);
      });
      return { publicUrl: dataUrl || null };
    } catch {
      return { publicUrl: null };
    }
  }

  try {
    const filePath = `${childId}/${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from("examination-photos")
      .upload(filePath, fileBlob, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (uploadError) {
      const msg = uploadError.message || "Gagal mengunggah foto.";
      return {
        publicUrl: null,
        warning: msg.toLowerCase().includes("bucket")
          ? 'Bucket penyimpanan "examination-photos" belum tersedia di Supabase Storage. Data angka antropometri tetap disimpan.'
          : `Foto gagal diunggah (${msg}). Data angka antropometri tetap disimpan.`,
      };
    }

    const { data: urlData } = supabase.storage
      .from("examination-photos")
      .getPublicUrl(filePath);

    return { publicUrl: urlData?.publicUrl || null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Kesalahan jaringan saat unggah foto";
    return {
      publicUrl: null,
      warning: `Foto gagal diunggah (${msg}). Data angka antropometri tetap disimpan.`,
    };
  }
}

/**
 * Mencatat hasil pengukuran antropometri & interpretasi Fuzzy Logic
 * Mendukung Supabase (saat sesi aktif) dan Local Store persisten (mode lokal/demo).
 */
export async function recordMeasurement(payload: {
  childId: string;
  posyanduId: string;
  examDate: string;
  ageInMonths: number;
  weightKg: number;
  heightCm: number;
  measurementMethod: "terlentang" | "berdiri";
  headCircumferenceCm?: number;
  lilaCm?: number;
  companionName?: string;
  companionRelation?: string;
  companionPhone?: string;
  notes?: string;
  photoUrl?: string | null;
  status?: "validated" | "draft";
  recordedBy?: string;
  assessment: {
    zScoreTbU: number;
    zScoreBbU: number;
    zScoreBbTb: number;
    stuntingStatus: string;
    wastingStatus: string;
    riskFlag: "NORMAL" | "NOTICE" | "MODERATE_RISK" | "HIGH_RISK" | "CRITICAL";
    actionAdvice: string;
  };
}): Promise<{ measurement: Record<string, unknown> | null; photoWarning?: string; error?: string }> {
  const activeUserId = await getActiveSupabaseUserId();
  if (!activeUserId) {
    const { exam } = addLocalExamRecord({
      childId: payload.childId,
      examDate: payload.examDate,
      ageMonths: payload.ageInMonths,
      weightKg: payload.weightKg,
      heightCm: payload.heightCm,
      method: payload.measurementMethod,
      headCircumferenceCm: payload.headCircumferenceCm,
      lilaCm: payload.lilaCm,
      companionName: payload.companionName,
      companionRelation: payload.companionRelation,
      companionPhone: payload.companionPhone,
      notes: payload.notes,
      photoUrl: payload.photoUrl,
      status: payload.status || "validated",
      recordedBy: payload.recordedBy || "Petugas Posyandu",
    });
    return { measurement: exam as unknown as Record<string, unknown> };
  }

  try {
    if (!UUID_REGEX.test(payload.childId)) {
      return {
        measurement: null,
        error: "ID balita tidak valid untuk penyimpanan Supabase (bukan UUID terdaftar).",
      };
    }

    const userId =
      payload.recordedBy && UUID_REGEX.test(payload.recordedBy)
        ? payload.recordedBy
        : activeUserId;

    let resolvedPosyanduId =
      payload.posyanduId && UUID_REGEX.test(payload.posyanduId)
        ? payload.posyanduId
        : "";

    if (!resolvedPosyanduId) {
      const { data: childRow } = await supabase
        .from("children")
        .select("posyandu_id")
        .eq("id", payload.childId)
        .maybeSingle();
      if (childRow?.posyandu_id && UUID_REGEX.test(childRow.posyandu_id)) {
        resolvedPosyanduId = childRow.posyandu_id;
      }
    }

    if (!resolvedPosyanduId) {
      const { data: posRows } = await supabase
        .from("posyandus")
        .select("id")
        .limit(1);
      if (posRows && posRows[0]?.id && UUID_REGEX.test(posRows[0].id)) {
        resolvedPosyanduId = posRows[0].id;
      } else {
        resolvedPosyanduId = DEFAULT_POSYANDU_ID;
      }
    }

    const normalizedExamDate =
      payload.examDate && payload.examDate.trim()
        ? payload.examDate.trim()
        : new Date().toISOString().split("T")[0];

    const normalizedHeadCirc =
      typeof payload.headCircumferenceCm === "number" &&
      Number.isFinite(payload.headCircumferenceCm) &&
      payload.headCircumferenceCm > 0
        ? Number(payload.headCircumferenceCm.toFixed(1))
        : null;

    const normalizedLila =
      typeof payload.lilaCm === "number" &&
      Number.isFinite(payload.lilaCm) &&
      payload.lilaCm > 0
        ? Number(payload.lilaCm.toFixed(1))
        : null;

    const normalizedNotes =
      payload.notes && payload.notes.trim() ? payload.notes.trim() : null;

    const baseRow = {
      child_id: payload.childId,
      posyandu_id: resolvedPosyanduId,
      exam_date: normalizedExamDate,
      age_in_months: Math.max(0, Math.round(Number(payload.ageInMonths) || 0)),
      weight_kg: Number(payload.weightKg.toFixed(2)),
      height_cm: Number(payload.heightCm.toFixed(1)),
      measurement_method: payload.measurementMethod,
      head_circumference_cm: normalizedHeadCirc,
      lila_cm: normalizedLila,
      notes: normalizedNotes,
      recorded_by: userId,
      status: payload.status || "validated",
    };

    let photoWarning: string | undefined;

    // 1. Insert Measurement (sertakan photo_url bila ada, fallback aman bila kolom belum ada)
    const initialRow = {
      ...baseRow,
      photo_url: payload.photoUrl ? payload.photoUrl : null,
    };

    let { data: measurement, error: mError } = await supabase
      .from("growth_measurements")
      .insert(initialRow)
      .select()
      .single();

    if (mError && mError.message.toLowerCase().includes("photo_url")) {
      if (payload.photoUrl) {
        photoWarning =
          'Kolom "photo_url" belum ditambahkan pada tabel growth_measurements. Data angka antropometri tetap tersimpan.';
      }
      const retry = await supabase
        .from("growth_measurements")
        .insert(baseRow)
        .select()
        .single();
      measurement = retry.data;
      mError = retry.error;
    }

    if (mError || !measurement) {
      throw mError || new Error("Gagal menyimpan data pengukuran ke growth_measurements.");
    }

    // 2. Insert Assessment
    const { error: aError } = await supabase.from("growth_assessments").insert({
      measurement_id: measurement.id,
      z_score_tb_u: Number.isFinite(payload.assessment.zScoreTbU)
        ? payload.assessment.zScoreTbU
        : 0,
      z_score_bb_u: Number.isFinite(payload.assessment.zScoreBbU)
        ? payload.assessment.zScoreBbU
        : 0,
      z_score_bb_tb: Number.isFinite(payload.assessment.zScoreBbTb)
        ? payload.assessment.zScoreBbTb
        : 0,
      stunting_status: payload.assessment.stuntingStatus,
      wasting_status: payload.assessment.wastingStatus,
      risk_flag: payload.assessment.riskFlag,
      action_advice: payload.assessment.actionAdvice || null,
      algorithm_version: "WHO-2006-v1.0",
    });
    if (aError) throw aError;

    return { measurement: measurement as Record<string, unknown>, photoWarning };
  } catch (err) {
    console.warn("recordMeasurement error:", err);
    return {
      measurement: null,
      error: extractSupabaseErrorMessage(err, "Gagal menyimpan pemeriksaan."),
    };
  }
}

/* ------------------------------------------------------------------ */
/* Pengumuman                                                           */
/* ------------------------------------------------------------------ */

export const LOCAL_ANNOUNCEMENTS_KEY = "sipenting_announcements_v1";
export const ANNOUNCEMENTS_SYNC_EVENT = "sipenting:announcements-updated";

function mapAnnouncementRow(item: SupabaseAnnouncementRow): Announcement {
  const createdAt = item.created_at || new Date().toISOString();
  return {
    id: item.id,
    title: item.title,
    category: item.category || "Pemberitahuan",
    content: item.content,
    date: createdAt.split("T")[0],
    createdAt,
    eventDate: item.event_date || undefined,
    location: item.location || undefined,
    publishedBy: item.published_by || "Petugas Posyandu",
    isImportant: Boolean(item.is_important),
  };
}

function readLocalAnnouncements(): Announcement[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_ANNOUNCEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Announcement[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAnnouncements(items: Announcement[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_ANNOUNCEMENTS_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_SYNC_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Mengambil daftar pengumuman jadwal Posyandu langsung dari Supabase (urut created_at DESC).
 */
export async function getAnnouncementsList(): Promise<Announcement[]> {
  try {
    const { data, error } = await supabase
      .from("announcements")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      const mapped = (data as unknown as SupabaseAnnouncementRow[]).map(mapAnnouncementRow);
      // Sinkronkan cache lokal agar tetap konsisten saat offline
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(LOCAL_ANNOUNCEMENTS_KEY, JSON.stringify(mapped));
        } catch {
          // ignore
        }
      }
      return mapped;
    }

    if (error) {
      console.warn("Gagal memuat pengumuman dari Supabase:", error.message);
    }
  } catch (err) {
    console.warn("Gagal terhubung ke Supabase untuk pengumuman:", err);
  }

  return readLocalAnnouncements();
}

export interface CreateAnnouncementPayload {
  title: string;
  category: Announcement["category"];
  content: string;
  eventDate?: string;
  location?: string;
  publishedBy?: string;
  isImportant?: boolean;
}

/**
 * Menyimpan pengumuman baru ke Supabase `announcements`.
 */
export async function createAnnouncement(
  payload: CreateAnnouncementPayload
): Promise<{ announcement: Announcement | null; mode: "supabase" | "local"; error?: string }> {
  const nowIso = new Date().toISOString();
  const insertBody = {
    title: payload.title.trim(),
    category: payload.category,
    content: payload.content.trim(),
    event_date: payload.eventDate || null,
    location: payload.location?.trim() || null,
    published_by: payload.publishedBy?.trim() || "Petugas Posyandu",
    is_important: Boolean(payload.isImportant),
    is_published: true,
  };

  try {
    const { data, error } = await supabase
      .from("announcements")
      .insert(insertBody)
      .select("*")
      .single();

    if (!error && data) {
      const created = mapAnnouncementRow(data as unknown as SupabaseAnnouncementRow);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_SYNC_EVENT));
      }
      return { announcement: created, mode: "supabase" };
    }

    if (error) {
      console.warn("Insert announcements ke Supabase gagal, fallback lokal:", error.message);
      const localItem: Announcement = {
        id: `ann-${Date.now()}`,
        title: insertBody.title,
        category: insertBody.category,
        content: insertBody.content,
        date: nowIso.split("T")[0],
        createdAt: nowIso,
        eventDate: payload.eventDate || undefined,
        location: insertBody.location || undefined,
        publishedBy: insertBody.published_by,
        isImportant: insertBody.is_important,
      };
      const existing = readLocalAnnouncements();
      writeLocalAnnouncements([localItem, ...existing]);
      return { announcement: localItem, mode: "local", error: error.message };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan pengumuman";
    const localItem: Announcement = {
      id: `ann-${Date.now()}`,
      title: insertBody.title,
      category: insertBody.category,
      content: insertBody.content,
      date: nowIso.split("T")[0],
      createdAt: nowIso,
      eventDate: payload.eventDate || undefined,
      location: insertBody.location || undefined,
      publishedBy: insertBody.published_by,
      isImportant: insertBody.is_important,
    };
    const existing = readLocalAnnouncements();
    writeLocalAnnouncements([localItem, ...existing]);
    return { announcement: localItem, mode: "local", error: msg };
  }

  return { announcement: null, mode: "supabase", error: "Tidak dapat menyimpan pengumuman." };
}

/**
 * Menghapus pengumuman dari Supabase `announcements`.
 */
export async function deleteAnnouncement(
  id: string
): Promise<{ success: boolean; mode: "supabase" | "local"; error?: string }> {
  try {
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (!error) {
      const filtered = readLocalAnnouncements().filter((item) => item.id !== id);
      writeLocalAnnouncements(filtered);
      return { success: true, mode: "supabase" };
    }

    console.warn("Delete announcements di Supabase gagal, fallback lokal:", error.message);
    const filtered = readLocalAnnouncements().filter((item) => item.id !== id);
    writeLocalAnnouncements(filtered);
    return { success: true, mode: "local", error: error.message };
  } catch (err) {
    const filtered = readLocalAnnouncements().filter((item) => item.id !== id);
    writeLocalAnnouncements(filtered);
    return {
      success: true,
      mode: "local",
      error: err instanceof Error ? err.message : "Gagal menghapus pengumuman.",
    };
  }
}

/* ------------------------------------------------------------------ */
/* Import massal (XLSX / CSV)                                           */
/* ------------------------------------------------------------------ */

export interface ImportResult {
  inserted: number;
  skippedDuplicates: number;
  measurementsSaved: number;
  warnings: string[];
}

/**
 * Mengirim hasil parse XLSX/CSV ke API route supaya disimpan ke Supabase.
 */
export async function importChildrenBulk(rows: Child[]): Promise<ImportResult> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    throw new Error(
      "Kamu belum login dengan akun Supabase asli (mode demo tidak punya sesi). Login ulang memakai akun staff yang terdaftar di Authentication > Users."
    );
  }

  const res = await fetch("/api/import-balita", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      rows: rows.map((c) => ({
        name: c.name,
        nik: c.nik,
        gender: c.gender,
        birthDate: c.birthDate,
        posyandu: c.posyandu,
        ageMonths: c.ageMonths,
        weight: c.weight,
        height: c.height,
        lastExamDate: c.lastExamDate,
        zScoreTbU: c.zScoreTbU,
        zScoreBbU: c.zScoreBbU,
        zScoreBbTb: c.zScoreBbTb,
        stuntingStatus: c.stuntingStatus,
        wastingStatus: c.wastingStatus,
        riskFlag: c.riskFlag,
      })),
    }),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Import gagal (HTTP ${res.status})`);
  return json as ImportResult;
}
