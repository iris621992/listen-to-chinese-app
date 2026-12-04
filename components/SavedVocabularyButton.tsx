"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import styles from "./SavedVocabularyButton.module.css";

type SaveState = "loading" | "guest" | "saved" | "unsaved" | "error";
type Folder = { id: string; folder_name: string; family_code: string };
type Props = { publicId: string; locale: string; headword?: string };

export default function SavedVocabularyButton({ publicId, locale, headword }: Props) {
  const vi = locale === "vi";
  const router = useRouter();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<SaveState>("loading");
  const [entryId, setEntryId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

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
    const onFocus = () => { if (active && !pickerOpen) void load(); };
    window.addEventListener("focus", onFocus);
    return () => { active = false; window.removeEventListener("focus", onFocus); };
  }, [publicId, refreshKey, pickerOpen]);

  useEffect(() => {
    if (!pickerOpen) return;
    searchRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (!busy) {
          event.preventDefault();
          setPickerOpen(false);
          triggerRef.current?.focus();
        }
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusables = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        "button:not([disabled]),input:not([disabled]),a[href]",
      ));
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [pickerOpen, busy]);

  async function requireUser() {
    const { data, error } = await getBrowserAuthClient().auth.getUser();
    if (error || !data.user || data.user.id !== userId) throw new Error("session");
    return data.user.id;
  }

  async function refreshPicker() {
    if (!entryId) throw new Error("entry");
    const uid = await requireUser();
    const client = getBrowserAuthClient();
    const [folderResult, memberResult] = await Promise.all([
      client.from("saved_library_folders")
        .select("id,folder_name,family_code")
        .eq("user_id", uid)
        .eq("family_code", "vocabulary")
        .order("created_at", { ascending: true }),
      client.from("saved_library_vocabulary_folder_items")
        .select("folder_id")
        .eq("user_id", uid)
        .eq("family_code", "vocabulary")
        .eq("lexical_entry_id", entryId),
    ]);
    if (folderResult.error || memberResult.error) throw new Error("folders");
    const owned = ((folderResult.data ?? []) as Folder[]).filter((folder: Folder) =>
      folder.family_code === "vocabulary");
    const ownedIds = new Set<string>(owned.map((folder: Folder) => folder.id));
    setFolders(owned);
    setSelectedFolderIds(((memberResult.data ?? []) as { folder_id: string }[])
      .map((item: { folder_id: string }) => item.folder_id)
      .filter((id: string) => ownedIds.has(id)));
  }

  async function openPicker() {
    if (busy || pickerOpen || state === "loading") return;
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
    setPickerOpen(true);
    setPickerLoading(true);
    setPickerError(null);
    setSearch("");
    setCreatingFolder(false);
    setNewFolderName("");
    try {
      await refreshPicker();
    } catch {
      setPickerError(vi ? "Không thể tải thư mục. Vui lòng thử lại." : "Unable to load folders. Please try again.");
    } finally {
      setPickerLoading(false);
    }
  }

  function closePicker() {
    if (busy) return;
    setPickerOpen(false);
    triggerRef.current?.focus();
  }

  function toggleFolder(folderId: string) {
    if (busy) return;
    setSelectedFolderIds((before) => before.includes(folderId)
      ? before.filter((id) => id !== folderId) : [...before, folderId]);
    setPickerError(null);
  }

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const name = newFolderName.trim().replace(/\s+/g, " ");
    if (!name || name.length > 80) {
      setPickerError(vi ? "Tên thư mục cần từ 1–80 ký tự." : "Folder name must be 1–80 characters.");
      return;
    }
    setBusy(true);
    setPickerError(null);
    try {
      const uid = await requireUser();
      const { data, error } = await getBrowserAuthClient().from("saved_library_folders")
        .insert({ user_id: uid, family_code: "vocabulary", folder_name: name })
        .select("id,folder_name,family_code").single();
      if (error || !data || data.family_code !== "vocabulary") throw new Error("create");
      setFolders((before) => [...before, data]);
      setSelectedFolderIds((before) => [...before, data.id]);
      setNewFolderName("");
      setCreatingFolder(false);
    } catch {
      setPickerError(vi ? "Không thể tạo thư mục. Kiểm tra tên và thử lại."
        : "Unable to create folder. Check the name and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveSelection() {
    if (!entryId || !userId || pickerLoading || busy || pickerError) return;
    setBusy(true);
    try {
      const uid = await requireUser();
      const client = getBrowserAuthClient();
      const validIds = new Set(folders.filter((folder) => folder.family_code === "vocabulary")
        .map((folder) => folder.id));
      if (selectedFolderIds.some((id) => !validIds.has(id))) throw new Error("folder");

      const { data: previousSave, error: saveLookupError } = await client
        .from("saved_library_vocabulary").select("lexical_entry_id")
        .eq("user_id", uid).eq("lexical_entry_id", entryId).maybeSingle();
      if (saveLookupError) throw saveLookupError;
      if (!previousSave) {
        const { error } = await client.from("saved_library_vocabulary")
          .insert({ user_id: userId, lexical_entry_id: entryId });
        if (error) throw error;
      }
      // Saving does not depend on folder selection; membership requires an existing save.
      setState("saved");
      const { data: current, error: membershipError } = await client
        .from("saved_library_vocabulary_folder_items").select("folder_id")
        .eq("user_id", uid).eq("family_code", "vocabulary")
        .eq("lexical_entry_id", entryId);
      if (membershipError) throw membershipError;
      const currentIds = new Set<string>(((current ?? []) as { folder_id: string }[])
        .map((item: { folder_id: string }) => item.folder_id));
      const selectedSet = new Set(selectedFolderIds);
      const toAdd = selectedFolderIds.filter((id) => !currentIds.has(id));
      const toRemove = [...currentIds].filter((id) => !selectedSet.has(id));
      if (toAdd.length > 0) {
        const { error } = await client.from("saved_library_vocabulary_folder_items")
          .insert(toAdd.map((folderId) => ({
            user_id: uid, folder_id: folderId, family_code: "vocabulary",
            lexical_entry_id: entryId,
          })));
        if (error) throw error;
      }
      if (toRemove.length > 0) {
        const { error } = await client.from("saved_library_vocabulary_folder_items")
          .delete().eq("user_id", uid).eq("lexical_entry_id", entryId)
          .in("folder_id", toRemove);
        if (error) throw error;
      }
      setPickerOpen(false);
      setErrorMessage(null);
      triggerRef.current?.focus();
    } catch {
      setPickerError(vi
        ? "Không thể cập nhật đầy đủ. Từ có thể đã được lưu; hãy thử lại để đồng bộ thư mục."
        : "Unable to update all folders. The word may already be saved; retry to sync folders.");
    } finally {
      setBusy(false);
    }
  }

  async function unsave() {
    if (!entryId || !userId || busy || !window.confirm(vi
      ? "Bỏ lưu từ này? Từ cũng sẽ được gỡ khỏi các thư mục của bạn."
      : "Unsave this word? It will also be removed from your folders.")) return;
    setBusy(true);
    setPickerError(null);
    try {
      const uid = await requireUser();
      const { data, error } = await getBrowserAuthClient().from("saved_library_vocabulary")
        .delete().eq("user_id", uid).eq("lexical_entry_id", entryId)
        .select("lexical_entry_id");
      if (error || data?.length !== 1) throw new Error("unsave");
      setState("unsaved");
      setPickerOpen(false);
      setSelectedFolderIds([]);
      triggerRef.current?.focus();
    } catch {
      setPickerError(vi ? "Không thể bỏ lưu từ. Vui lòng thử lại." : "Unable to unsave. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = state === "saved"
    ? (vi ? "Đã lưu · Chọn thư mục" : "Saved · Edit folders")
    : state === "guest"
      ? (vi ? "Đăng nhập để lưu" : "Sign in to save")
      : state === "error"
        ? (vi ? "Thử lại" : "Try again")
        : state === "loading"
          ? (vi ? "Đang kiểm tra…" : "Checking…")
          : (vi ? "Lưu từ" : "Save word");

  const filteredFolders = folders.filter((folder) => folder.folder_name
    .toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));

  return <div className={styles.wrap}>
    <button
      ref={triggerRef}
      className={styles.saveButton}
      type="button"
      onClick={() => { void openPicker(); }}
      disabled={busy || state === "loading"}
      aria-pressed={state === "saved"}
      aria-haspopup="dialog"
      aria-expanded={pickerOpen}
      data-saved={state === "saved" ? "true" : "false"}
    >
      <span aria-hidden="true">{state === "saved" ? "♥" : "♡"}</span>
      {title}
    </button>
    {state === "saved" ? (
      <Link className={styles.libraryLink}
        href={vi ? "/account/saved/vocabulary?uiLang=vi" : "/account/saved/vocabulary"}>
        {vi ? "Thư viện đã lưu" : "Saved library"}
      </Link>
    ) : null}
    {errorMessage ? <span className={styles.error} role="alert">{errorMessage}</span> : null}

    {pickerOpen ? createPortal(
      <div className={styles.backdrop}>
        <div className={styles.dialog} role="dialog" aria-modal="true"
          aria-labelledby="saved-folder-dialog-heading" ref={dialogRef}>
          <div className={styles.dialogHeader}>
            <div>
              <h2 id="saved-folder-dialog-heading">{vi ? "Thêm vào thư viện từ vựng" : "Save to vocabulary library"}</h2>
              {headword ? <p className={styles.headword}>{headword}</p> : null}
            </div>
            <button type="button" className={styles.closeButton} onClick={closePicker}
              disabled={busy} aria-label={vi ? "Đóng" : "Close"}>×</button>
          </div>

          <label className={styles.searchLabel} htmlFor="saved-folder-search">
            {vi ? "Tìm thư mục" : "Search folders"}
          </label>
          <input ref={searchRef} className={styles.searchInput}
            id="saved-folder-search" type="search"
            placeholder={vi ? "Tìm kiếm thư mục..." : "Find a folder..."}
            value={search} onChange={(event) => setSearch(event.target.value)} />

          <div className={styles.folderList} aria-label={vi ? "Chọn thư mục" : "Choose folders"}>
            {pickerLoading ? <p className={styles.empty}>{vi ? "Đang tải thư mục…" : "Loading folders…"}</p>
              : filteredFolders.length ? filteredFolders.map((folder) => (
                <label key={folder.id} className={styles.folderOption}>
                  <input type="checkbox" disabled={busy || Boolean(pickerError)}
                    checked={selectedFolderIds.includes(folder.id)}
                    onChange={() => toggleFolder(folder.id)} />
                  <span>{folder.folder_name}</span>
                </label>
              )) : <p className={styles.empty}>{search.trim()
                ? (vi ? "Không tìm thấy thư mục." : "No matching folders.")
                : (vi ? "Bạn chưa có thư mục nào." : "No folders yet.")}</p>}
          </div>
          <p className={styles.hint}>{vi
            ? "Có thể chọn nhiều thư mục. Nếu không chọn, từ vẫn nằm trong “Tất cả từ đã lưu”."
            : "Choose multiple folders or none. Without a folder, the word stays in “All saved words”."}</p>

          {creatingFolder ? <form className={styles.createForm} onSubmit={(event) => { void createFolder(event); }}>
            <label htmlFor="saved-new-folder">{vi ? "Tên thư mục mới" : "New folder name"}</label>
            <div className={styles.createRow}>
              <input id="saved-new-folder" value={newFolderName} maxLength={80} required
                onChange={(event) => setNewFolderName(event.target.value)} />
              <button type="submit" disabled={busy || pickerLoading}>{vi ? "Tạo" : "Create"}</button>
              <button type="button" className={styles.cancelCreate} disabled={busy}
                onClick={() => { setCreatingFolder(false); setNewFolderName(""); }}>{vi ? "Hủy" : "Cancel"}</button>
            </div>
          </form> : <button className={styles.addFolder} type="button"
            disabled={busy || pickerLoading}
            onClick={() => { setCreatingFolder(true); setPickerError(null); }}>
            + {vi ? "Tạo thư mục mới" : "Create a new folder"}
          </button>}

          {pickerError ? <p role="alert" className={styles.error}>{pickerError}</p> : null}
          <div className={styles.dialogFooter}>
            {state === "saved" ? <button type="button" className={styles.unsave}
              disabled={busy || pickerLoading} onClick={() => { void unsave(); }}>
              {vi ? "Bỏ lưu từ" : "Unsave word"}
            </button> : null}
            <button type="button" className={styles.cancelButton}
              onClick={closePicker} disabled={busy}>{vi ? "Hủy" : "Cancel"}</button>
            <button type="button" className={styles.confirmButton}
              disabled={busy || pickerLoading || Boolean(pickerError)}
              onClick={() => { void saveSelection(); }}>
              {busy ? (vi ? "Đang lưu…" : "Saving…") : (vi ? "Xong" : "Done")}
            </button>
          </div>
        </div>
      </div>, document.body,
    ) : null}
  </div>;
}
