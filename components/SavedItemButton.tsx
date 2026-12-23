"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import { accountHref } from "@/lib/auth/accountLocale";
import { COLLECTION_NAME_MAX, SAVED_STORAGE, cleanCollectionName, type SavedKind } from "@/lib/savedLibrary";
import { createCollection } from "@/lib/savedLibraryWrites";
import ItemNotes from "./ItemNotes";
import styles from "./SavedItemButton.module.css";

type SaveState = "loading" | "guest" | "saved" | "unsaved" | "error";
type Folder = { id: string; folder_name: string };
/** publicId is the identifier in the lesson address: a Vocabulary public id or a character key. */
type Props = { kind: SavedKind; publicId: string; locale: string; headword?: string };

export default function SavedItemButton({ kind, publicId, locale, headword }: Props) {
  const vi = locale === "vi";
  const { saved: savedTable, members: memberTable, key: keyColumn } = SAVED_STORAGE[kind];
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
        // A character key is already permanent; a Vocabulary address is resolved to its permanent entry.
        const { data: id, error: resolveError } = kind === "character"
          ? { data: publicId, error: null }
          : await client.rpc("saved_library_vocabulary_resolve_public_id_v1", { p_public_id: publicId });
        if (resolveError || typeof id !== "string") throw new Error("resolve");
        const { data: saved, error: lookupError } = await client
          .from(savedTable)
          .select(keyColumn)
          .eq("user_id", auth.user.id)
          .eq(keyColumn, id)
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
  }, [kind, publicId, refreshKey, pickerOpen, savedTable, keyColumn]);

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
        .select("id,folder_name")
        .eq("user_id", uid)
        .order("created_at", { ascending: true }),
      client.from(memberTable)
        .select("folder_id")
        .eq("user_id", uid)
        .eq(keyColumn, entryId),
    ]);
    if (folderResult.error || memberResult.error) throw new Error("folders");
    const owned = (folderResult.data ?? []) as Folder[];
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
      setPickerError(vi ? "Không thể tải bộ sưu tập. Vui lòng thử lại." : "Unable to load collections. Please try again.");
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
    const name = cleanCollectionName(newFolderName);
    if (!name) {
      setPickerError(vi ? "Tên bộ sưu tập cần từ 1–80 ký tự." : "Collection name must be 1–80 characters.");
      return;
    }
    setBusy(true);
    setPickerError(null);
    try {
      await requireUser();
      const created = await createCollection(name);
      setFolders((before) => [...before, { id: created.id, folder_name: created.name }]);
      setSelectedFolderIds((before) => [...before, created.id]);
      setNewFolderName("");
      setCreatingFolder(false);
    } catch {
      setPickerError(vi ? "Không thể tạo bộ sưu tập. Kiểm tra tên và thử lại."
        : "Unable to create the collection. Check the name and try again.");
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
      const validIds = new Set(folders.map((folder) => folder.id));
      if (selectedFolderIds.some((id) => !validIds.has(id))) throw new Error("folder");

      const { data: previousSave, error: saveLookupError } = await client
        .from(savedTable).select(keyColumn)
        .eq("user_id", uid).eq(keyColumn, entryId).maybeSingle();
      if (saveLookupError) throw saveLookupError;
      if (!previousSave) {
        const { error } = await client.from(savedTable)
          .insert({ user_id: userId, [keyColumn]: entryId });
        if (error) throw error;
      }
      // Saving does not depend on folder selection; membership requires an existing save.
      setState("saved");
      const { data: current, error: membershipError } = await client
        .from(memberTable).select("folder_id")
        .eq("user_id", uid)
        .eq(keyColumn, entryId);
      if (membershipError) throw membershipError;
      const currentIds = new Set<string>(((current ?? []) as { folder_id: string }[])
        .map((item: { folder_id: string }) => item.folder_id));
      const selectedSet = new Set(selectedFolderIds);
      const toAdd = selectedFolderIds.filter((id) => !currentIds.has(id));
      const toRemove = [...currentIds].filter((id) => !selectedSet.has(id));
      if (toAdd.length > 0) {
        const { error } = await client.from(memberTable)
          .insert(toAdd.map((folderId) => ({
            user_id: uid, folder_id: folderId, [keyColumn]: entryId,
          })));
        if (error) throw error;
      }
      if (toRemove.length > 0) {
        const { error } = await client.from(memberTable)
          .delete().eq("user_id", uid).eq(keyColumn, entryId)
          .in("folder_id", toRemove);
        if (error) throw error;
      }
      setPickerOpen(false);
      setErrorMessage(null);
      triggerRef.current?.focus();
    } catch {
      setPickerError(vi
        ? "Chưa cập nhật đủ. Mục có thể đã được lưu, vui lòng thử lại."
        : "Not everything was updated. The item may already be saved; please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function unsave() {
    if (!entryId || !userId || busy || !window.confirm(vi
      ? "Bỏ lưu mục này? Mục cũng sẽ rời khỏi mọi bộ sưu tập."
      : "Unsave this? It will also leave every collection.")) return;
    setBusy(true);
    setPickerError(null);
    try {
      const uid = await requireUser();
      const { data, error } = await getBrowserAuthClient().from(savedTable)
        .delete().eq("user_id", uid).eq(keyColumn, entryId)
        .select(keyColumn);
      if (error || data?.length !== 1) throw new Error("unsave");
      setState("unsaved");
      setPickerOpen(false);
      setSelectedFolderIds([]);
      triggerRef.current?.focus();
    } catch {
      setPickerError(vi ? "Không thể bỏ lưu. Vui lòng thử lại." : "Unable to unsave. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = state === "saved"
    ? (vi ? "Đã lưu · Chọn bộ" : "Saved · Edit collections")
    : state === "guest"
      ? (vi ? "Đăng nhập để lưu" : "Sign in to save")
      : state === "error"
        ? (vi ? "Thử lại" : "Try again")
        : state === "loading"
          ? (vi ? "Đang kiểm tra…" : "Checking…")
          : (vi ? "Lưu" : "Save");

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
    {entryId ? <ItemNotes key={entryId} locale={vi ? "vi" : "en"} item={{ kind, id: entryId }} headword={headword}
      className={styles.saveButton} /> : null}
    {state === "saved" ? (
      <Link className={styles.libraryLink}
        href={accountHref("/account/saved", vi ? "vi" : "en")}>
        {vi ? "Xem mục đã lưu" : "See saved items"}
      </Link>
    ) : null}
    {errorMessage ? <span className={styles.error} role="alert">{errorMessage}</span> : null}

    {pickerOpen ? createPortal(
      <div className={styles.backdrop}>
        <div className={styles.dialog} role="dialog" aria-modal="true"
          aria-labelledby="saved-folder-dialog-heading" ref={dialogRef}>
          <div className={styles.dialogHeader}>
            <div>
              <h2 id="saved-folder-dialog-heading">{vi ? "Lưu vào thư viện" : "Save to your library"}</h2>
              {headword ? <p className={styles.headword}>{headword}</p> : null}
            </div>
            <button type="button" className={styles.closeButton} onClick={closePicker}
              disabled={busy} aria-label={vi ? "Đóng" : "Close"}>×</button>
          </div>

          <label className={styles.searchLabel} htmlFor="saved-folder-search">
            {vi ? "Tìm bộ sưu tập" : "Search collections"}
          </label>
          <input ref={searchRef} className={styles.searchInput}
            id="saved-folder-search" type="search"
            placeholder={vi ? "Tìm bộ sưu tập..." : "Find a collection..."}
            value={search} onChange={(event) => setSearch(event.target.value)} />

          <div className={styles.folderList} aria-label={vi ? "Chọn bộ sưu tập" : "Choose collections"}>
            {pickerLoading ? <p className={styles.empty}>{vi ? "Đang tải bộ sưu tập…" : "Loading collections…"}</p>
              : filteredFolders.length ? filteredFolders.map((folder) => (
                <label key={folder.id} className={styles.folderOption}>
                  <input type="checkbox" disabled={busy || Boolean(pickerError)}
                    checked={selectedFolderIds.includes(folder.id)}
                    onChange={() => toggleFolder(folder.id)} />
                  <span>{folder.folder_name}</span>
                </label>
              )) : <p className={styles.empty}>{search.trim()
                ? (vi ? "Không tìm thấy bộ sưu tập." : "No matching collections.")
                : (vi ? "Bạn chưa có bộ sưu tập nào." : "No collections yet.")}</p>}
          </div>
          <p className={styles.hint}>{vi
            ? "Có thể chọn nhiều bộ, hoặc không chọn bộ nào. Mục luôn có trong Đã lưu."
            : "Choose several collections or none. The item is always in Saved."}</p>

          {creatingFolder ? <form className={styles.createForm} onSubmit={(event) => { void createFolder(event); }}>
            <label htmlFor="saved-new-folder">{vi ? "Tên bộ sưu tập mới" : "New collection name"}</label>
            <div className={styles.createRow}>
              <input id="saved-new-folder" value={newFolderName} maxLength={COLLECTION_NAME_MAX} required
                onChange={(event) => setNewFolderName(event.target.value)} />
              <button type="submit" disabled={busy || pickerLoading}>{vi ? "Tạo" : "Create"}</button>
              <button type="button" className={styles.cancelCreate} disabled={busy}
                onClick={() => { setCreatingFolder(false); setNewFolderName(""); }}>{vi ? "Hủy" : "Cancel"}</button>
            </div>
          </form> : <button className={styles.addFolder} type="button"
            disabled={busy || pickerLoading}
            onClick={() => { setCreatingFolder(true); setPickerError(null); }}>
            + {vi ? "Tạo bộ sưu tập mới" : "Create a new collection"}
          </button>}

          {pickerError ? <p role="alert" className={styles.error}>{pickerError}</p> : null}
          <div className={styles.dialogFooter}>
            {state === "saved" ? <button type="button" className={styles.unsave}
              disabled={busy || pickerLoading} onClick={() => { void unsave(); }}>
              {vi ? "Bỏ lưu" : "Unsave"}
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
