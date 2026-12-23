"use client";

import type { AccountLocale } from "@/lib/auth/accountLocale";
import type { LearnerNote } from "@/lib/learnerNotes";
import { csvFile } from "@/lib/savedLibrary";
import { saveCsv } from "@/lib/saveCsv";
import styles from "./Account.module.css";

export default function DownloadNotes({ locale, notes }: { locale: AccountLocale; notes: LearnerNote[] }) {
  const vi = locale === "vi";
  return <button type="button" className={styles.secondary} disabled={notes.length === 0}
    onClick={() => saveCsv(vi ? "YunChinese ghi chú" : "YunChinese notes", csvFile([
      vi ? ["Ghi chú", "Về", "Pinyin", "Cần tìm hiểu", "Ngày ghi"] : ["Note", "About", "Pinyin", "To look up", "Written on"],
      ...notes.map((note) => [note.body, note.item?.text ?? "", note.item?.pinyin ?? "",
        note.toResearch ? (vi ? "Có" : "Yes") : "", note.createdAt.slice(0, 10)]),
    ]))}>{vi ? "Tải về" : "Download"}</button>;
}
