"use client";

import type { AccountLocale } from "@/lib/auth/accountLocale";
import { savedItemsCsv, type Collection, type SavedItem } from "@/lib/savedLibrary";
import styles from "./Account.module.css";

export default function DownloadList({ locale, items, collections, fileName, label }: {
  locale: AccountLocale; items: SavedItem[]; collections: Collection[]; fileName: string; label: string;
}) {
  function download() {
    const url = URL.createObjectURL(new Blob([savedItemsCsv(items, collections, locale)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName.replace(/[\\/:*?"<>|]+/g, " ").trim() || "yunchinese"}.csv`;
    link.click();
    // The browser still reads the address right after the click.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
  return <button type="button" className={styles.secondary} disabled={items.length === 0} onClick={download}>{label}</button>;
}
