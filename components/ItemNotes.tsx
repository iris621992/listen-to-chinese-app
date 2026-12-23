"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { accountHref, type AccountLocale } from "@/lib/auth/accountLocale";
import { NOTE_MAX, cleanNote, itemKey, type NoteItem } from "@/lib/learnerNotes";
import { addNote, notesAbout } from "@/lib/learnerNotesWrites";
import styles from "@/app/account/Account.module.css";

/** Button for signed-in learners that shows their notes about one word or character and adds a new one. */
export default function ItemNotes({ locale, item, headword, className, onSaved }: {
  locale: AccountLocale; item: NoteItem; headword?: string; className: string; onSaved?: () => void;
}) {
  const vi = locale === "vi";
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const [earlier, setEarlier] = useState<{ id: string; body: string }[] | null>(null);
  const [body, setBody] = useState("");
  const [toResearch, setToResearch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  async function load() {
    try { setEarlier(await notesAbout(item)); } catch {
      setNotice({ ok: false, text: vi ? "Chưa tải được ghi chú cũ. Bạn vẫn có thể viết ghi chú mới." : "Earlier notes could not be loaded. You can still write a new one." });
    }
  }
  function open() {
    setOpened(true);
    setNotice(null);
    void load();
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = cleanNote(body);
    if (!clean || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await addNote({ body: clean, item, toResearch });
      setBody("");
      setToResearch(false);
      setNotice({ ok: true, text: vi ? "Đã lưu ghi chú." : "Note saved." });
      await load();
      onSaved?.();
    } catch {
      setNotice({ ok: false, text: vi ? "Chưa lưu được. Nội dung vẫn còn ở đây, vui lòng thử lại." : "The note was not saved. Your text is still here; please try again." });
    } finally {
      setBusy(false);
    }
  }
  const all = accountHref("/account/notes", locale);

  return <>
    <button type="button" className={className} aria-haspopup="dialog" onClick={open}>{vi ? "Ghi chú" : "Notes"}</button>
    {opened ? createPortal(<dialog className={styles.dialog} aria-labelledby={`${id}-title`}
      ref={(node) => { dialog.current = node; if (node && !node.open) node.showModal(); }}
      onClose={() => setOpened(false)}>
      <form className={styles.form} onSubmit={(event) => { void submit(event); }}>
        <h2 id={`${id}-title`} className={styles.heading}>{vi ? "Ghi chú" : "Notes"}
          {headword ? <> {vi ? "về" : "about"} <span lang="zh" className={styles.han}>{headword}</span></> : null}</h2>
        <textarea className={styles.textarea} rows={4} value={body} maxLength={NOTE_MAX} required autoFocus
          onChange={(event) => setBody(event.target.value)}
          aria-label={vi ? "Nội dung ghi chú" : "Note"}
          placeholder={vi ? "Điều cần nhớ, hoặc chỗ bạn còn thắc mắc" : "Something to remember, or a question you still have"} />
        <label className={styles.check}><input type="checkbox" checked={toResearch} onChange={(event) => setToResearch(event.target.checked)} />
          {vi ? "Cần tìm hiểu thêm" : "Look this up later"}</label>
        {notice ? <p role={notice.ok ? "status" : "alert"} className={notice.ok ? styles.notice : styles.error}>{notice.text}</p> : null}
        <div className={styles.row}>
          <button type="submit" className={styles.primary} disabled={busy || !cleanNote(body)}>{vi ? "Lưu ghi chú" : "Save note"}</button>
          <button type="button" className={styles.secondary} onClick={() => dialog.current?.close()}>{vi ? "Đóng" : "Close"}</button>
        </div>
        {earlier?.length ? <div>
          <div className={styles.between}>
            <h3 className={styles.label} style={{ margin: 0 }}>{vi ? `Đã ghi trước đây (${earlier.length})` : `Written earlier (${earlier.length})`}</h3>
            <Link className={styles.textButton} href={`${all}${all.includes("?") ? "&" : "?"}about=${encodeURIComponent(itemKey(item))}`}>
              {vi ? "Sửa hoặc xóa" : "Edit or delete"}</Link>
          </div>
          <ul className={styles.noteHistory}>{earlier.map((note) => <li key={note.id} className={styles.noteBody}>{note.body}</li>)}</ul>
        </div> : null}
      </form>
    </dialog>, document.body) : null}
  </>;
}
