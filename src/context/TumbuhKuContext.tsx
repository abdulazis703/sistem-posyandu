"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Child, ExamRecord, Parent } from "@/lib/mockData";
import {
  CHILDREN_STORAGE_KEY,
  CHILDREN_SYNC_EVENT,
  CreateChildFamilyPayload,
  EXAMS_SYNC_EVENT,
  PARENTS_SYNC_EVENT,
  loadLocalExams,
  resetLocalStore,
} from "@/lib/localStore";
import {
  createChildWithFamily,
  getChildrenList,
  getParentAccountsList,
  recordMeasurement,
} from "@/lib/supabase/dataService";

export type ToastVariant = "success" | "error" | "info";

interface ToastState {
  id: number;
  message: string;
  variant: ToastVariant;
}

export interface AddExamInput {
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
  assessment: {
    zScoreTbU: number;
    zScoreBbU: number;
    zScoreBbTb: number;
    stuntingStatus: string;
    wastingStatus: string;
    riskFlag: "NORMAL" | "NOTICE" | "MODERATE_RISK" | "HIGH_RISK" | "CRITICAL";
    actionAdvice: string;
  };
}

interface TumbuhKuContextValue {
  children: Child[];
  parents: Parent[];
  exams: ExamRecord[];
  loading: boolean;
  refreshAll: () => Promise<void>;
  addChildWithFamily: (
    payload: CreateChildFamilyPayload
  ) => Promise<{ success: boolean; child?: Child; error?: string }>;
  addExamination: (
    payload: AddExamInput
  ) => Promise<{ success: boolean; warning?: string; error?: string }>;
  resetStore: () => Promise<void>;
  showToast: (message: string, variant?: ToastVariant) => void;
}

const TumbuhKuContext = createContext<TumbuhKuContextValue | null>(null);

export function TumbuhKuProvider({ children: node }: { children: React.ReactNode }) {
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [parentsList, setParentsList] = useState<Parent[]>([]);
  const [examsList, setExamsList] = useState<ExamRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "success") => {
      const id = Date.now();
      setToast({ id, message, variant });
      setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 4200);
    },
    []
  );

  const refreshAll = useCallback(async () => {
    try {
      const [cRows, pRows] = await Promise.all([
        getChildrenList(),
        getParentAccountsList(),
      ]);
      setChildrenList(cRows);
      setParentsList(pRows);
      setExamsList(loadLocalExams());
    } catch (err) {
      console.error("TumbuhKuProvider refreshAll error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();

    const onChildrenSync = (e: Event) => {
      const detail = (e as CustomEvent<Child[]>).detail;
      if (Array.isArray(detail)) setChildrenList(detail);
    };
    const onParentsSync = (e: Event) => {
      const detail = (e as CustomEvent<Parent[]>).detail;
      if (Array.isArray(detail)) setParentsList(detail);
    };
    const onExamsSync = (e: Event) => {
      const detail = (e as CustomEvent<ExamRecord[]>).detail;
      if (Array.isArray(detail)) setExamsList(detail);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === CHILDREN_STORAGE_KEY) {
        void refreshAll();
      }
    };

    window.addEventListener(CHILDREN_SYNC_EVENT, onChildrenSync);
    window.addEventListener(PARENTS_SYNC_EVENT, onParentsSync);
    window.addEventListener(EXAMS_SYNC_EVENT, onExamsSync);
    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener(CHILDREN_SYNC_EVENT, onChildrenSync);
      window.removeEventListener(PARENTS_SYNC_EVENT, onParentsSync);
      window.removeEventListener(EXAMS_SYNC_EVENT, onExamsSync);
      window.removeEventListener("storage", onStorage);
    };
  }, [refreshAll]);

  const addChildWithFamily = useCallback(
    async (payload: CreateChildFamilyPayload) => {
      const res = await createChildWithFamily(payload);
      if (!res.child) {
        return {
          success: false,
          error: res.error || "Gagal menyimpan data balita.",
        };
      }
      await refreshAll();
      return { success: true, child: res.child };
    },
    [refreshAll]
  );

  const addExamination = useCallback(
    async (payload: AddExamInput) => {
      const res = await recordMeasurement(payload);
      if (!res.measurement) {
        return {
          success: false,
          error: res.error || "Gagal menyimpan hasil pemeriksaan.",
        };
      }
      await refreshAll();
      return { success: true, warning: res.photoWarning };
    },
    [refreshAll]
  );

  const resetStore = useCallback(async () => {
    resetLocalStore();
    await refreshAll();
    showToast("Data berhasil dikembalikan ke awal", "info");
  }, [refreshAll, showToast]);

  return (
    <TumbuhKuContext.Provider
      value={{
        children: childrenList,
        parents: parentsList,
        exams: examsList,
        loading,
        refreshAll,
        addChildWithFamily,
        addExamination,
        resetStore,
        showToast,
      }}
    >
      {node}

      {/* Global Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-[200] max-w-sm px-4 py-3.5 rounded-2xl shadow-xl border flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${
            toast.variant === "error"
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : toast.variant === "info"
              ? "bg-slate-900 border-slate-800 text-white"
              : "bg-emerald-700 border-emerald-600 text-white"
          }`}
        >
          <span className="material-symbols-outlined text-[22px] shrink-0">
            {toast.variant === "error"
              ? "error"
              : toast.variant === "info"
              ? "info"
              : "check_circle"}
          </span>
          <p className="text-xs sm:text-sm font-semibold leading-snug">
            {toast.message}
          </p>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="ml-1 opacity-80 hover:opacity-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </TumbuhKuContext.Provider>
  );
}

export function useTumbuhKu() {
  const ctx = useContext(TumbuhKuContext);
  if (!ctx) {
    throw new Error("useTumbuhKu harus digunakan di dalam TumbuhKuProvider");
  }
  return ctx;
}
