"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Child } from "@/lib/mockData";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getActiveSupabaseUserId, getChildrenList } from "@/lib/supabase/dataService";
import {
  CHILDREN_STORAGE_KEY,
  CHILDREN_SYNC_EVENT,
  loadLocalChildren,
  resetLocalStore,
  saveLocalChildren,
} from "@/lib/localStore";

export { CHILDREN_STORAGE_KEY, CHILDREN_SYNC_EVENT };

export function getStoredChildren(): Child[] {
  return loadLocalChildren();
}

export function clearStoredChildren() {
  if (typeof window === "undefined") return;
  resetLocalStore();
}

export interface UseChildrenDataOptions {
  parentId?: string;
  enabled?: boolean;
}

/**
 * Custom hook sumber tunggal untuk mengambil data balita aktual dari Supabase (jika sesi aktif)
 * atau dari Local Store persisten (mode lokal/demo).
 */
export default function useChildrenData(options?: UseChildrenDataOptions) {
  const [children, setChildrenState] = useState<Child[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const childrenRef = useRef<Child[]>([]);

  const explicitParentId = options?.parentId;
  const enabled = options?.enabled ?? true;

  useEffect(() => {
    childrenRef.current = children;
  }, [children]);

  const loadChildren = useCallback(async () => {
    if (!enabled) {
      return;
    }

    setLoading(true);
    try {
      const supabaseUid = await getActiveSupabaseUserId();

      // Mode Supabase aktif: hormati Auth-First Query Gating & isolasi parent_id
      if (supabaseUid) {
        if (explicitParentId !== undefined) {
          if (!explicitParentId) {
            setChildrenState([]);
            return;
          }
          const rows = await getChildrenList({ parentId: explicitParentId });
          setChildrenState(rows);
          return;
        }

        const user = await getCurrentUser();
        if (!user?.id) {
          setChildrenState([]);
          return;
        }
        const rows =
          user.role === "parent"
            ? await getChildrenList({ parentId: user.id })
            : await getChildrenList();
        setChildrenState(rows);
        return;
      }

      // Mode Lokal / Demo: baca dari Local Store persisten (localStorage)
      if (explicitParentId !== undefined) {
        if (!explicitParentId) {
          setChildrenState([]);
          return;
        }
        const rows = await getChildrenList({ parentId: explicitParentId });
        setChildrenState(rows);
        return;
      }

      const user = await getCurrentUser();
      const rows =
        user?.role === "parent" && user.id
          ? await getChildrenList({ parentId: user.id })
          : await getChildrenList();

      setChildrenState(rows);
    } catch (err) {
      console.error("useChildrenData gagal memuat data balita:", err);
      setChildrenState(loadLocalChildren());
    } finally {
      setLoading(false);
    }
  }, [enabled, explicitParentId]);

  useEffect(() => {
    void loadChildren();

    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<Child[]>).detail;
      if (Array.isArray(detail)) {
        if (explicitParentId !== undefined) {
          setChildrenState(
            explicitParentId
              ? detail.filter((c) => c.parentId === explicitParentId)
              : []
          );
        } else {
          setChildrenState(detail);
        }
      } else {
        void loadChildren();
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === CHILDREN_STORAGE_KEY) {
        void loadChildren();
      }
    };

    window.addEventListener(CHILDREN_SYNC_EVENT, handleSync);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(CHILDREN_SYNC_EVENT, handleSync);
      window.removeEventListener("storage", handleStorage);
    };
  }, [loadChildren, explicitParentId]);

  const setChildren = useCallback(
    (newData: Child[] | ((prev: Child[]) => Child[])) => {
      const next = typeof newData === "function" ? newData(childrenRef.current) : newData;
      setChildrenState(next);
      saveLocalChildren(next);
    },
    []
  );

  const resetChildren = useCallback(() => {
    resetLocalStore();
    void loadChildren();
  }, [loadChildren]);

  return {
    children,
    loading,
    refresh: loadChildren,
    setChildren,
    resetChildren,
    hasCustomData: false,
  };
}
