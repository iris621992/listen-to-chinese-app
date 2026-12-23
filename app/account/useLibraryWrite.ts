"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AccountLocale } from "@/lib/auth/accountLocale";

export type WriteNotice = { ok: boolean; text: string };

/** Runs one change at a time, then reloads the page data so lists and counts stay correct. */
export function useLibraryWrite(locale: AccountLocale) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [notice, setNotice] = useState<WriteNotice | null>(null);

  async function write(action: () => Promise<void>, success: string): Promise<boolean> {
    if (running) return false;
    setRunning(true);
    setNotice(null);
    try {
      await action();
      setNotice({ ok: true, text: success });
      return true;
    } catch {
      setNotice({ ok: false, text: locale === "vi"
        ? "Chưa cập nhật được. Vui lòng tải lại trang rồi thử lại."
        : "That did not work. Please reload the page and try again." });
      return false;
    } finally {
      setRunning(false);
      startRefresh(() => router.refresh());
    }
  }
  return { write, busy: running || refreshing, notice, setNotice };
}
