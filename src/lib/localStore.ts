import {
  Child,
  ExamRecord,
  FamilyRelation,
  Parent,
  mockChildren,
  mockExamRecords,
  mockParents,
} from "@/lib/mockData";
import { analyzeGrowthFuzzy, GrowthFuzzyResult } from "@/utils/fuzzyNutrition";
import type { UserProfile } from "@/lib/supabase/auth";

export const CHILDREN_STORAGE_KEY = "tumbuhku_store_children_v1";
export const PARENTS_STORAGE_KEY = "tumbuhku_store_parents_v1";
export const EXAMS_STORAGE_KEY = "tumbuhku_store_exams_v1";
export const DEMO_USER_STORAGE_KEY = "tumbuhku_demo_user_v1";

export const CHILDREN_SYNC_EVENT = "tumbuhku_children_updated";
export const PARENTS_SYNC_EVENT = "tumbuhku_parents_updated";
export const EXAMS_SYNC_EVENT = "tumbuhku_exams_updated";

export function isSupabaseEnvConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function normalizePosyanduName(raw: string): string {
  const cleaned = raw.replace(/\s*\([^)]*\)\s*$/, "").trim();
  return cleaned || "Posyandu Melati 01";
}

export function computeRiskFlagFromFuzzy(
  fuzzy: GrowthFuzzyResult
): Child["riskFlag"] {
  if (
    fuzzy.statusGizi.pbu === "Sangat Pendek" ||
    fuzzy.statusGizi.pbu === "Pendek" ||
    fuzzy.statusGizi.imtu === "Gizi Buruk" ||
    fuzzy.statusGizi.imtu === "Gizi Kurang" ||
    fuzzy.statusGizi.bbtb === "Gizi Buruk" ||
    fuzzy.statusGizi.bbtb === "Gizi Kurang" ||
    fuzzy.statusGizi.bbtb === "Obesitas"
  ) {
    return "HIGH_RISK";
  }
  if (
    fuzzy.statusGizi.bbu !== "Berat Badan Normal" ||
    fuzzy.statusGizi.imtu !== "Gizi Baik" ||
    fuzzy.statusGizi.bbtb !== "Gizi Baik"
  ) {
    return "MODERATE_RISK";
  }
  return "NORMAL";
}

function getSeededChildren(): Child[] {
  return mockChildren.map((c) => {
    if (c.weight > 0 && c.height > 0) {
      const fuzzy = analyzeGrowthFuzzy({
        ageMonths: Math.max(0, Math.min(60, c.ageMonths)),
        gender: c.gender || "L",
        weightKg: c.weight,
        heightCm: c.height,
      });
      return {
        ...c,
        stuntingStatus: fuzzy.statusGizi.pbu,
        wastingStatus: fuzzy.statusGizi.imtu,
        bbuStatus: fuzzy.statusGizi.bbu,
        fuzzyResult: fuzzy,
        riskFlag: computeRiskFlagFromFuzzy(fuzzy),
      };
    }
    return c;
  });
}

function emitEvent(name: string, detail: unknown) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function loadLocalChildren(): Child[] {
  if (typeof window === "undefined") return getSeededChildren();
  try {
    const raw = localStorage.getItem(CHILDREN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as Child[];
    }
  } catch {
    // ignore parse errors
  }
  const seeded = getSeededChildren();
  try {
    localStorage.setItem(CHILDREN_STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // ignore quota errors
  }
  return seeded;
}

export function saveLocalChildren(children: Child[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CHILDREN_STORAGE_KEY, JSON.stringify(children));
  } catch {
    // ignore quota errors
  }
  emitEvent(CHILDREN_SYNC_EVENT, children);
}

export function loadLocalParents(): Parent[] {
  if (typeof window === "undefined") return mockParents;
  try {
    const raw = localStorage.getItem(PARENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as Parent[];
    }
  } catch {
    // ignore parse errors
  }
  try {
    localStorage.setItem(PARENTS_STORAGE_KEY, JSON.stringify(mockParents));
  } catch {
    // ignore quota errors
  }
  return mockParents;
}

export function saveLocalParents(parents: Parent[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PARENTS_STORAGE_KEY, JSON.stringify(parents));
  } catch {
    // ignore quota errors
  }
  emitEvent(PARENTS_SYNC_EVENT, parents);
}

export function loadLocalExams(): ExamRecord[] {
  if (typeof window === "undefined") return mockExamRecords;
  try {
    const raw = localStorage.getItem(EXAMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ExamRecord[];
    }
  } catch {
    // ignore parse errors
  }
  try {
    localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(mockExamRecords));
  } catch {
    // ignore quota errors
  }
  return mockExamRecords;
}

export function saveLocalExams(exams: ExamRecord[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(EXAMS_STORAGE_KEY, JSON.stringify(exams));
  } catch {
    // ignore quota errors
  }
  emitEvent(EXAMS_SYNC_EVENT, exams);
}

export function resetLocalStore() {
  if (typeof window === "undefined") return;
  const seededChildren = getSeededChildren();
  saveLocalChildren(seededChildren);
  saveLocalParents(mockParents);
  saveLocalExams(mockExamRecords);
}

export function getDemoUser(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DEMO_USER_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as UserProfile;
  } catch {
    // ignore
  }
  return null;
}

export function setDemoUser(user: UserProfile | null) {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export interface CreateChildFamilyPayload {
  id?: string;
  childName: string;
  nik: string;
  birthDate: string;
  ageMonths: number;
  gender: "L" | "P";
  posyandu: string;
  posyanduId?: string;
  birthWeightKg: number;
  birthHeightCm: number;
  isPrematur?: boolean;
  gestationalAgeWeeks?: number;
  motherName: string;
  motherNik?: string;
  motherPhone?: string;
  fatherName: string;
  fatherNik?: string;
  fatherPhone?: string;
  caregiverName?: string;
  caregiverRelation?: string;
  caregiverPhone?: string;
  parentId?: string;
  fotoUrl?: string | null;
}

export function buildChildAndFuzzy(payload: CreateChildFamilyPayload): {
  child: Child;
  initialExam: ExamRecord;
  fuzzy: GrowthFuzzyResult;
} {
  const posyanduClean = normalizePosyanduName(payload.posyandu);
  const clampedAge = Math.max(0, Math.min(60, payload.ageMonths));
  const fuzzy = analyzeGrowthFuzzy({
    ageMonths: clampedAge,
    gender: payload.gender,
    weightKg: payload.birthWeightKg,
    heightCm: payload.birthHeightCm,
  });

  const riskFlag = computeRiskFlagFromFuzzy(fuzzy);
  const today = new Date().toISOString().split("T")[0];
  const childId = payload.id || `child-${Date.now()}`;

  const familyRelations: FamilyRelation[] = [];
  if (payload.motherName.trim()) {
    familyRelations.push({
      relationType: "Ibu Kandung",
      name: payload.motherName.trim(),
      nik: payload.motherNik?.trim() || undefined,
      phone: payload.motherPhone?.trim() || undefined,
      isPrimaryContact: true,
    });
  }
  if (payload.fatherName.trim()) {
    familyRelations.push({
      relationType: "Bapak Kandung",
      name: payload.fatherName.trim(),
      nik: payload.fatherNik?.trim() || undefined,
      phone: payload.fatherPhone?.trim() || undefined,
    });
  }
  if (payload.caregiverName?.trim()) {
    familyRelations.push({
      relationType: (payload.caregiverRelation as FamilyRelation["relationType"]) || "Wali",
      name: payload.caregiverName.trim(),
      phone: payload.caregiverPhone?.trim() || undefined,
    });
  }

  const primaryParentName = payload.motherName.trim() || payload.fatherName.trim() || "Orang Tua";

  const child: Child = {
    id: childId,
    name: payload.childName.trim(),
    nik: payload.nik.trim(),
    gender: payload.gender,
    birthDate: payload.birthDate,
    ageMonths: payload.ageMonths,
    parentName: primaryParentName,
    parentId: payload.parentId || `parent-${Date.now()}`,
    motherName: payload.motherName.trim() || undefined,
    motherNik: payload.motherNik?.trim() || undefined,
    motherPhone: payload.motherPhone?.trim() || undefined,
    fatherName: payload.fatherName.trim() || undefined,
    fatherNik: payload.fatherNik?.trim() || undefined,
    fatherPhone: payload.fatherPhone?.trim() || undefined,
    guardianName: payload.caregiverName?.trim() || undefined,
    guardianRelation: payload.caregiverRelation || undefined,
    guardianPhone: payload.caregiverPhone?.trim() || undefined,
    familyRelations,
    posyandu: posyanduClean,
    posyanduId: payload.posyanduId || "11111111-1111-1111-1111-111111111111",
    lastExamDate: today,
    weight: payload.birthWeightKg,
    height: payload.birthHeightCm,
    zScoreTbU: 0,
    zScoreBbU: 0,
    zScoreBbTb: 0,
    stuntingStatus: fuzzy.statusGizi.pbu,
    wastingStatus: fuzzy.statusGizi.imtu,
    bbuStatus: fuzzy.statusGizi.bbu,
    fuzzyResult: fuzzy,
    riskFlag,
    isPrematur: payload.isPrematur,
    fotoUrl: payload.fotoUrl ?? null,
  };

  const initialExam: ExamRecord = {
    id: `exam-init-${Date.now()}`,
    childId,
    childName: child.name,
    examDate: today,
    ageMonths: payload.ageMonths,
    weight: payload.birthWeightKg,
    height: payload.birthHeightCm,
    method: payload.ageMonths < 24 ? "terlentang" : "berdiri",
    recordedBy: "Petugas Posyandu",
    companionName: primaryParentName,
    companionRelation: "Ibu Kandung",
    companionPhone: payload.motherPhone?.trim() || payload.fatherPhone?.trim() || undefined,
    zScoreTbU: 0,
    zScoreBbU: 0,
    zScoreBbTb: 0,
    stuntingStatus: fuzzy.statusGizi.pbu,
    wastingStatus: fuzzy.statusGizi.imtu,
    bbuStatus: fuzzy.statusGizi.bbu,
    fuzzyResult: fuzzy,
    riskFlag,
    notes: "Registrasi balita baru & pengukuran awal.",
    status: "validated",
  };

  return { child, initialExam, fuzzy };
}

export function addLocalChildWithFamily(payload: CreateChildFamilyPayload): Child {
  const existingParents = loadLocalParents();
  const existingChildren = loadLocalChildren();
  const existingExams = loadLocalExams();

  // Cari apakah akun orang tua sudah terdaftar (berdasarkan ID, NIK Ibu, atau Nama Ibu)
  const matchedParent = existingParents.find(
    (p) =>
      (payload.parentId && p.id === payload.parentId) ||
      (payload.motherNik && p.nik && p.nik === payload.motherNik.trim()) ||
      (payload.motherName &&
        p.name.trim().toLowerCase() === payload.motherName.trim().toLowerCase())
  );

  const resolvedParentId = matchedParent?.id || payload.parentId || `parent-${Date.now()}`;
  const { child, initialExam } = buildChildAndFuzzy({
    ...payload,
    parentId: resolvedParentId,
  });

  // Upsert parent record
  let nextParents: Parent[];
  if (matchedParent) {
    nextParents = existingParents.map((p) => {
      if (p.id !== matchedParent.id) return p;
      const updatedChildrenList = [
        {
          id: child.id,
          name: child.name,
          age: `${child.ageMonths} Bulan`,
          status: child.stuntingStatus,
          relation: "Anak Kandung",
        },
        ...p.children.filter((ch) => ch.id !== child.id),
      ];
      return {
        ...p,
        spouseName: payload.fatherName.trim() || p.spouseName,
        spouseNik: payload.fatherNik?.trim() || p.spouseNik,
        spousePhone: payload.fatherPhone?.trim() || p.spousePhone,
        childrenCount: updatedChildrenList.length,
        children: updatedChildrenList,
      };
    });
  } else {
    const newParent: Parent = {
      id: resolvedParentId,
      name: payload.motherName.trim() || payload.fatherName.trim() || "Orang Tua",
      roleInFamily: "Ibu Kandung",
      spouseName: payload.fatherName.trim() || undefined,
      spouseNik: payload.fatherNik?.trim() || undefined,
      spousePhone: payload.fatherPhone?.trim() || undefined,
      phone: payload.motherPhone?.trim() || payload.fatherPhone?.trim() || "-",
      email: "-",
      nik: payload.motherNik?.trim() || payload.fatherNik?.trim() || "-",
      address: "-",
      posyandu: child.posyandu,
      childrenCount: 1,
      children: [
        {
          id: child.id,
          name: child.name,
          age: `${child.ageMonths} Bulan`,
          status: child.stuntingStatus,
          relation: "Anak Kandung",
        },
      ],
      joinDate: new Date().toISOString().split("T")[0],
    };
    nextParents = [newParent, ...existingParents];
  }

  const nextChildren = [child, ...existingChildren.filter((c) => c.id !== child.id)];
  const nextExams = [initialExam, ...existingExams];

  saveLocalParents(nextParents);
  saveLocalChildren(nextChildren);
  saveLocalExams(nextExams);

  return child;
}

export interface AddLocalExamPayload {
  childId: string;
  examDate: string;
  ageMonths: number;
  weightKg: number;
  heightCm: number;
  method: "terlentang" | "berdiri";
  headCircumferenceCm?: number;
  lilaCm?: number;
  companionName?: string;
  companionRelation?: string;
  companionPhone?: string;
  notes?: string;
  photoUrl?: string | null;
  status: "validated" | "draft";
  recordedBy?: string;
}

export function addLocalExamRecord(payload: AddLocalExamPayload): {
  exam: ExamRecord;
  updatedChild: Child | null;
} {
  const existingChildren = loadLocalChildren();
  const existingExams = loadLocalExams();
  const existingParents = loadLocalParents();

  const targetChild = existingChildren.find((c) => c.id === payload.childId) || null;
  const gender: "L" | "P" = targetChild?.gender || "L";
  const clampedAge = Math.max(0, Math.min(60, payload.ageMonths));

  const fuzzy = analyzeGrowthFuzzy({
    ageMonths: clampedAge,
    gender,
    weightKg: payload.weightKg,
    heightCm: payload.heightCm,
  });
  const riskFlag = computeRiskFlagFromFuzzy(fuzzy);

  const exam: ExamRecord = {
    id: `exam-${Date.now()}`,
    childId: payload.childId,
    childName: targetChild?.name || "Balita",
    examDate: payload.examDate,
    ageMonths: clampedAge,
    weight: payload.weightKg,
    height: payload.heightCm,
    headCircumference: payload.headCircumferenceCm,
    lila: payload.lilaCm,
    method: payload.method,
    recordedBy: payload.recordedBy || "Petugas Posyandu",
    companionName: payload.companionName || targetChild?.motherName || targetChild?.parentName,
    companionRelation: payload.companionRelation || "Ibu Kandung",
    companionPhone: payload.companionPhone || targetChild?.motherPhone,
    zScoreTbU: 0,
    zScoreBbU: 0,
    zScoreBbTb: 0,
    stuntingStatus: fuzzy.statusGizi.pbu,
    wastingStatus: fuzzy.statusGizi.imtu,
    bbuStatus: fuzzy.statusGizi.bbu,
    fuzzyResult: fuzzy,
    riskFlag,
    notes: payload.notes,
    photoUrl: payload.photoUrl ?? null,
    status: payload.status,
  };

  let updatedChild: Child | null = null;
  const nextChildren = existingChildren.map((c) => {
    if (c.id !== payload.childId) return c;
    updatedChild = {
      ...c,
      lastExamDate: payload.examDate,
      ageMonths: Math.round(clampedAge),
      weight: payload.weightKg,
      height: payload.heightCm,
      headCircumference: payload.headCircumferenceCm ?? c.headCircumference,
      lila: payload.lilaCm ?? c.lila,
      stuntingStatus: fuzzy.statusGizi.pbu,
      wastingStatus: fuzzy.statusGizi.imtu,
      bbuStatus: fuzzy.statusGizi.bbu,
      fuzzyResult: fuzzy,
      riskFlag,
    };
    return updatedChild;
  });

  const nextExams = [exam, ...existingExams];

  // Sinkronkan ringkasan status balita di akun orang tua terkait
  const nextParents = existingParents.map((p) => {
    if (!updatedChild || p.id !== updatedChild.parentId) return p;
    return {
      ...p,
      children: p.children.map((ch) =>
        ch.id === updatedChild!.id
          ? {
              ...ch,
              age: `${updatedChild!.ageMonths} Bulan`,
              status: updatedChild!.stuntingStatus,
            }
          : ch
      ),
    };
  });

  saveLocalExams(nextExams);
  saveLocalChildren(nextChildren);
  saveLocalParents(nextParents);

  return { exam, updatedChild };
}
