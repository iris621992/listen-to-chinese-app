"use client";

import { useId, useRef, useState } from "react";
import type { AccountLocale } from "@/lib/auth/accountLocale";
import {
  DOWNLOAD_COLUMNS, downloadColumnName, filterSavedItems, savedItemsCsv,
  type Collection, type DownloadColumn, type SavedItem, type SavedKind,
} from "@/lib/savedLibrary";
import styles from "./Account.module.css";

const KINDS = ["all", "vocabulary", "character"] as const;

export default function DownloadList({ locale, items, collections, fileName, label, chooseCollection = false }: {
  locale: AccountLocale; items: SavedItem[]; collections: Collection[]; fileName: string; label: string;
  /** Offer "which collection"; off when the list already is one collection. */
  chooseCollection?: boolean;
}) {
  const vi = locale === "vi";
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<SavedKind | "all">("all");
  const [collectionId, setCollectionId] = useState("all");
  const [columns, setColumns] = useState<readonly DownloadColumn[]>(DOWNLOAD_COLUMNS);
  const chosen = filterSavedItems(items, { query: "", kind, collection: collectionId, sort: "new" });
  const kindName = { all: vi ? "Tất cả" : "Everything", vocabulary: vi ? "Từ vựng" : "Words", character: vi ? "Hán tự" : "Characters" };

  function download() {
    const name = collections.find((collection) => collection.id === collectionId)?.name ?? fileName;
    const url = URL.createObjectURL(new Blob([savedItemsCsv(chosen, collections, locale, columns)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "yunchinese"}.csv`;
    link.click();
    // The browser still reads the address right after the click.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    dialog.current?.close();
  }

  return <>
    <button type="button" className={styles.secondary} disabled={items.length === 0} aria-haspopup="dialog"
      onClick={() => dialog.current?.showModal()}>{label}</button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={`${id}-title`}>
      <form className={styles.form} onSubmit={(event) => { event.preventDefault(); download(); }}>
        <h2 id={`${id}-title`} className={styles.heading}>{vi ? "Chọn nội dung tải về" : "Choose what to download"}</h2>
        <fieldset className={styles.choices}>
          <legend>{vi ? "Tải những mục nào" : "Which items"}</legend>
          {KINDS.map((value) => <label key={value}>
            <input type="radio" name={`${id}-kind`} checked={kind === value} onChange={() => setKind(value)} />{kindName[value]}</label>)}
        </fieldset>
        {chooseCollection && collections.length ? <label className={styles.stack} style={{ gap: 6 }}>
          <span className={styles.label}>{vi ? "Trong bộ sưu tập" : "In collection"}</span>
          <select className={styles.select} style={{ flex: "none" }} value={collectionId} onChange={(event) => setCollectionId(event.target.value)}>
            <option value="all">{vi ? "Mọi mục đã lưu" : "All saved items"}</option>
            {collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.name}</option>)}
          </select>
        </label> : null}
        <fieldset className={styles.choices}>
          <legend>{vi ? "Thông tin đi kèm chữ Hán" : "Details next to the Chinese"}</legend>
          {DOWNLOAD_COLUMNS.map((column) => <label key={column}>
            <input type="checkbox" checked={columns.includes(column)}
              onChange={(event) => setColumns(event.target.checked ? [...columns, column] : columns.filter((other) => other !== column))} />
            {downloadColumnName(column, locale)}</label>)}
        </fieldset>
        <p className={styles.muted} role="status">{chosen.length
          ? (vi ? `File có ${chosen.length} mục, mở được bằng Excel.` : `${chosen.length} ${chosen.length === 1 ? "item" : "items"}. Opens in Excel.`)
          : (vi ? "Không có mục nào khớp lựa chọn này." : "Nothing matches this choice.")}</p>
        <div className={styles.row}>
          <button type="submit" className={styles.primary} disabled={!chosen.length}>{vi ? "Tải về" : "Download"}</button>
          <button type="button" className={styles.secondary} onClick={() => dialog.current?.close()}>{vi ? "Hủy" : "Cancel"}</button>
        </div>
      </form>
    </dialog>
  </>;
}
