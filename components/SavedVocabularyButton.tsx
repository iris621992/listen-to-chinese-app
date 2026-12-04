"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import styles from "./SavedVocabularyButton.module.css";

type SaveState = "loading" | "guest" | "saved" | "unsaved" | "error";
type Props = { publicId: string; locale: string };

export default function SavedVocabularyButton({ publicId, locale }: Props) {
  const vi = locale === "vi";
  const router = useRouter();
  const [state, setState] = useState<SaveState>("loading");
  const [entryId, setEntryId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const client = getBrowserAuthClient();
    async function load() {
      try {
        const { data: auth, error: authError } = await client.auth.getUser();
        if (!active) return;
        if (authError || !auth.user) {
          setState("guest");
          setEntryId(null);
          setUserId(null);
          return;
        }

        const { data: id, error: resolveError } = await client.rpc(
          "saved_library_vocabulary_resolve_public_id_v1",
          { p_public_id: publicId },
        );
        if (resolveError || typeof id !== "string") throw new Error("resolve");
        const { data: saved, error: lookupError } = await client
          .from("saved_library_vocabulary")
          .select("lexical_entry_id")
          .eq("user_id", auth.user.id)
          .eq("lexical_entry_id", id)
          .maybeSingle();
        if (lookupError) throw lookupError;
        if (!active) return;
        setUserId(auth.user.id);
        setEntryId(id);
        setState(saved ? "saved" : "unsaved");
      } catch {
        if (active) setState("error");
      }
    }
    void load();
    const onFocus = () => { if (active) void load(); };
    window.addEventListener("focus", onFocus);
    return () => { active = false; window.removeEventListener("focus", onFocus); };
  }, [publicId, refreshKey]);

  async function toggle() {
    if (busy || state === "loading") return;
    if (state === "guest") {
      router.push(vi ? "/login?uiLang=vi" : "/login");
      return;
    }
    if (state === "error") {
      setState("loading");
      setErrorMessage(null);
      setRefreshKey((key) => key + 1);
      return;
    }
    if (!entryId || !userId) return;
    setBusy(true);
    setErrorMessage(null);
    try {
      const client = getBrowserAuthClient();
      const { data: auth, error: authError } = await client.auth.getUser();
      if (authError || auth.user?.id !== userId) throw new Error("session");

      if (state === "saved") {
        const { data, error } = await client.from("saved_library_vocabulary")
          .delete()
          .eq("user_id", userId)
          .eq("lexical_entry_id", entryId)
          .select("lexical_entry_id");
        if (error || data?.length !== 1) throw new Error("remove");
        setState("unsaved");
      } else {
        const { error } = await client.from("saved_library_vocabulary")
          .insert({ user_id: userId, lexical_entry_id: entryId });
        if (error) throw error;
        setState("saved");
      }
    } catch {
      setErrorMessage(vi ? "Không thể cập nhật. Vui lòng thử lại." : "Unable to update. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = state === "saved"
    ? (vi ? "Đã lưu ✓" : "Saved ✓")
    : state === "guest"
      ? (vi ? "Đăng nhập để lưu" : "Sign in to save")
      : state === "error"
        ? (vi ? "Thử lại" : "Try again")
        : state === "loading"
          ? (vi ? "Đang kiểm tra…" : "Checking…")
          : (vi ? "Lưu từ" : "Save word");

  return <div className={styles.wrap}>
    <button
      className={styles.saveButton}
      type="button"
      onClick={() => { void toggle(); }}
      disabled={busy || state === "loading"}
      aria-pressed={state === "saved"}
      data-saved={state === "saved" ? "true" : "false"}
    >
      <span aria-hidden="true">{state === "saved" ? "♥" : "♡"}</span>
      {busy ? (vi ? "Đang lưu…" : "Updating…") : title}
    </button>
    {state === "saved" ? (
      <Link className={styles.libraryLink} href={vi ? "/account/saved/vocabulary?uiLang=vi" : "/account/saved/vocabulary"}>
        {vi ? "Thư viện đã lưu" : "Saved library"}
      </Link>
    ) : null}
    {errorMessage ? <span className={styles.error} role="alert">{errorMessage}</span> : null}
  </div>;
}
