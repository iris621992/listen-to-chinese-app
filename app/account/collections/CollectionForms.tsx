"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { accountHref, type AccountLocale } from "@/lib/auth/accountLocale";
import { COLLECTION_NAME_MAX, cleanCollectionName, type Collection } from "@/lib/savedLibrary";
import { createCollection, deleteCollection, renameCollection } from "@/lib/savedLibraryWrites";
import { useLibraryWrite } from "../useLibraryWrite";
import styles from "../Account.module.css";

export function CreateCollection({ locale }: { locale: AccountLocale }) {
  const vi = locale === "vi";
  const [name, setName] = useState("");
  const { write, busy, notice } = useLibraryWrite(locale);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = cleanCollectionName(name);
    if (!clean) return;
    if (await write(async () => { await createCollection(clean); }, vi ? `Đã tạo bộ ${clean}.` : `Created ${clean}.`)) setName("");
  }
  return <form className={styles.form} onSubmit={(event) => { void submit(event); }}>
    <div className={styles.row}>
      <input className={styles.input} value={name} maxLength={COLLECTION_NAME_MAX} required
        onChange={(event) => setName(event.target.value)}
        aria-label={vi ? "Tên bộ sưu tập mới" : "New collection name"}
        placeholder={vi ? "Tên bộ mới, ví dụ: Họp với khách hàng" : "New name, e.g. Client meetings"} />
      <button type="submit" className={styles.primary} disabled={busy}>{vi ? "Tạo bộ sưu tập" : "Create collection"}</button>
    </div>
    {notice ? <p role={notice.ok ? "status" : "alert"} className={notice.ok ? styles.notice : styles.error}>{notice.text}</p> : null}
  </form>;
}

export function EditCollection({ locale, collection }: { locale: AccountLocale; collection: Collection }) {
  const vi = locale === "vi";
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(collection.name);
  const { write, busy, notice } = useLibraryWrite(locale);

  async function rename(event: FormEvent) {
    event.preventDefault();
    const clean = cleanCollectionName(name);
    if (!clean) return;
    if (await write(() => renameCollection(collection.id, clean), vi ? "Đã đổi tên." : "Renamed.")) setEditing(false);
  }
  async function remove() {
    if (!window.confirm(vi
      ? `Xóa bộ ${collection.name}? Các mục bên trong vẫn còn trong Đã lưu.`
      : `Delete ${collection.name}? Its items stay in Saved.`)) return;
    try {
      await deleteCollection(collection.id);
      router.replace(accountHref("/account/collections", locale));
      router.refresh();
    } catch {
      await write(() => Promise.reject(new Error("delete")), "");
    }
  }
  return <>
    {editing ? <form className={styles.row} onSubmit={(event) => { void rename(event); }}>
      <input className={styles.input} value={name} maxLength={COLLECTION_NAME_MAX} required autoFocus
        onChange={(event) => setName(event.target.value)} aria-label={vi ? "Tên bộ sưu tập" : "Collection name"} />
      <button type="submit" className={styles.primary} disabled={busy}>{vi ? "Lưu tên" : "Save name"}</button>
      <button type="button" className={styles.secondary} disabled={busy}
        onClick={() => { setName(collection.name); setEditing(false); }}>{vi ? "Hủy" : "Cancel"}</button>
    </form> : <>
      <button type="button" className={styles.secondary} disabled={busy} onClick={() => setEditing(true)}>{vi ? "Đổi tên" : "Rename"}</button>
      <button type="button" className={styles.danger} disabled={busy} onClick={() => { void remove(); }}>{vi ? "Xóa bộ" : "Delete"}</button>
    </>}
    {notice ? <p role={notice.ok ? "status" : "alert"} className={notice.ok ? styles.notice : styles.error}>{notice.text}</p> : null}
  </>;
}
