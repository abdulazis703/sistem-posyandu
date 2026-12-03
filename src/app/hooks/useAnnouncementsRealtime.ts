"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { Announcement } from "@/lib/mockData";
import { supabase } from "@/lib/supabase/client";
import {
  ANNOUNCEMENTS_SYNC_EVENT,
  CreateAnnouncementPayload,
  LOCAL_ANNOUNCEMENTS_KEY,
  createAnnouncement as createAnnouncementService,
  deleteAnnouncement as deleteAnnouncementService,
  getAnnouncementsList,
} from "@/lib/supabase/dataService";

export function useAnnouncementsRealtime() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const channelId = useId();

  const refresh = useCallback(async () => {
    try {
      const list = await getAnnouncementsList();
      setAnnouncements(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const list = await getAnnouncementsList();
        if (active) {
          setAnnouncements(list);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void load();

    const channel = supabase
      .channel(`realtime-announcements-${channelId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "announcements" },
        () => {
          void load();
        }
      )
      .subscribe();

    const handleSync = () => {
      void load();
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_ANNOUNCEMENTS_KEY) {
        void load();
      }
    };

    window.addEventListener(ANNOUNCEMENTS_SYNC_EVENT, handleSync);
    window.addEventListener("storage", handleStorage);

    return () => {
      active = false;
      window.removeEventListener(ANNOUNCEMENTS_SYNC_EVENT, handleSync);
      window.removeEventListener("storage", handleStorage);
      void supabase.removeChannel(channel);
    };
  }, [channelId]);

  const createAnnouncement = useCallback(
    async (payload: CreateAnnouncementPayload) => {
      const result = await createAnnouncementService(payload);
      if (result.announcement) {
        setAnnouncements((prev) => {
          const withoutDup = prev.filter((item) => item.id !== result.announcement!.id);
          return [result.announcement!, ...withoutDup];
        });
      }
      return result;
    },
    []
  );

  const deleteAnnouncement = useCallback(async (id: string) => {
    const result = await deleteAnnouncementService(id);
    if (result.success) {
      setAnnouncements((prev) => prev.filter((item) => item.id !== id));
    }
    return result;
  }, []);

  return {
    announcements,
    loading,
    refresh,
    createAnnouncement,
    deleteAnnouncement,
  };
}
