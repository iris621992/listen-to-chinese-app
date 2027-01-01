"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { AccountLocale } from "@/lib/auth/accountLocale";
import {
  NOTE_MAX, cleanNote, filterNotes, groupNotes, itemKey, monthName, noteMonths, type LearnerNote, type NoteFilter, type NoteItem,
} from "@/lib/learnerNotes";
import { addNote, deleteNote, editNote, markNote, type NoteDraft } from "@/lib/learnerNotesWrites";
import { savedItemHref, type SavedItem } from "@/lib/savedLibrary";
import { PAGE_SIZE, pageCount } from "@/lib/pages";
import Pager from "../Pager";
import { useLibraryWrite } from "../useLibraryWrite";
import styles from "../Account.module.css";

const ALL: NoteFilter = { query: "", about: "all", month: "all", mark: "all" };
const neverChanges = () => () => {};
type Choice = { item: NoteItem; label: string };

export default function NotesList({ locale, notes, saved, initialAbout }: {
  locale: AccountLocale; notes: LearnerNote[]; saved: SavedItem[]; initialAbout: string;
}) {
  const vi = locale === "vi";
  const [filter, setFilter] = useState<NoteFilter>({ ...ALL, about: initialAbout });
  const [wantedPage, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [writing, setWriting] = useState(false);
  const { write, busy, notice } = useLibraryWrite(locale);
  // Dates depend on the learner's clock, so they appear once the page runs in the browser.
  const inBrowser = useSyncExternalStore(neverChanges, () => true, () => false);

  // Saved items first, then anything already noted about that is not saved (any more).
  const choices = new Map<string, Choice>();
  for (const item of [...saved, ...notes.flatMap((note) => note.item ?? [])]) {
    if (item.text && !choices.has(itemKey(item))) {
      choices.set(itemKey(item), { item: { kind: item.kind, id: item.id }, label: [item.text, item.pinyin].filter(Boolean).join(" · ") });
    }
  }
  const found = filterNotes(notes, filter);
  // Deleting the last item of the last page leads back to the page before it.
  const page = Math.min(wantedPage, pageCount(found.length));
  const shown = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const groups = inBrowser ? groupNotes(shown, locale, new Date()) : [{ key: "all", label: "", notes: shown }];
  const oneItem = notes.find((note) => note.item && itemKey(note.item) === filter.about)?.item;
  const narrowed = filter.query.trim() !== "" || filter.about !== "all" || filter.month !== "all";

  function change(next: Partial<NoteFilter>) {
    setFilter((before) => ({ ...before, ...next }));
    setPage(1);
    setOpen(null);
    setEditing(false);
  }
  async function remove(note: LearnerNote) {
    if (!window.confirm(vi ? "Xóa ghi chú này? Không khôi phục được." : "Delete this note? It cannot be undone.")) return;
    if (await write(() => deleteNote(note.id), vi ? "Đã xóa ghi chú." : "Note deleted.")) setOpen(null);
  }
  const day = (note: LearnerNote) => inBrowser
    ? new Date(note.createdAt).toLocaleDateString(vi ? "vi-VN" : "en", { day: "numeric", month: "numeric" }) : "";

  return <>
    <section className={styles.card}>
      {writing ? <NoteForm locale={locale} choices={choices} busy={busy} submitLabel={vi ? "Lưu ghi chú" : "Save note"}
        onCancel={() => setWriting(false)}
        onSubmit={async (draft) => {
          if (await write(() => addNote(draft), vi ? "Đã lưu ghi chú." : "Note saved.")) {
            setWriting(false);
            // Show the new note even when a filter would hide it.
            change(ALL);
          }
        }} />
        : <button type="button" className={styles.textarea} style={{ textAlign: "left", cursor: "text", color: "var(--text-secondary)" }}
          onClick={() => setWriting(true)}>{vi ? "Viết ghi chú mới…" : "Write a new note…"}</button>}
    </section>
    {notice ? <p role={notice.ok ? "status" : "alert"} className={notice.ok ? styles.notice : styles.error}>{notice.text}</p> : null}

    {notes.length ? <>
      <div className={styles.row}>
        <input className={styles.input} type="search" value={filter.query} maxLength={80}
          onChange={(event) => change({ query: event.target.value })}
          aria-label={vi ? "Tìm trong ghi chú" : "Search notes"} placeholder={vi ? "Tìm trong ghi chú" : "Search notes"} />
        <select className={styles.select} value={filter.about} aria-label={vi ? "Lọc theo nội dung" : "Filter by subject"}
          onChange={(event) => change({ about: event.target.value })}>
          <option value="all">{vi ? "Mọi loại" : "All kinds"}</option>
          <option value="vocabulary">{vi ? "Về từ vựng" : "About words"}</option>
          <option value="character">{vi ? "Về Hán tự" : "About characters"}</option>
          <option value="free">{vi ? "Ghi chú tự do" : "Free notes"}</option>
          {oneItem ? <option value={itemKey(oneItem)}>{vi ? "Về" : "About"} {oneItem.text ?? (vi ? "một bài đang chỉnh sửa" : "a lesson being edited")}</option> : null}
        </select>
        <select className={styles.select} value={filter.month} aria-label={vi ? "Lọc theo tháng" : "Filter by month"}
          onChange={(event) => change({ month: event.target.value })}>
          <option value="all">{vi ? "Mọi thời gian" : "Any time"}</option>
          {inBrowser ? noteMonths(notes).map((month) => <option key={month} value={month}>{monthName(month, locale)}</option>) : null}
        </select>
      </div>
      <div className={styles.row}>
        {([["all", vi ? "Tất cả" : "All"], ["research", vi ? "Cần tìm hiểu" : "To look up"], ["pinned", vi ? "Đã ghim" : "Pinned"]] as const)
          .map(([mark, label]) => <button key={mark} type="button" className={styles.chip} aria-pressed={filter.mark === mark}
            onClick={() => change({ mark })}>{label} {filterNotes(notes, { ...filter, mark }).length}</button>)}
        {narrowed ? <>
          <span role="status" className={styles.muted}>{vi ? `Tìm thấy ${found.length} ghi chú` : `${found.length} found`}</span>
          <button type="button" className={styles.textButton} onClick={() => change(ALL)}>{vi ? "Xóa lọc" : "Clear filters"}</button>
        </> : null}
      </div>
    </> : <p className={styles.muted}>{vi
      ? "Bạn chưa có ghi chú nào. Bạn cũng có thể bấm nút Ghi chú ngay trong bài từ vựng hoặc Hán tự."
      : "No notes yet. You can also press Notes on any word or character lesson."}</p>}

    <div ref={top} className={styles.listTop} />
    {groups.map((group) => group.notes.length ? <section key={group.key} className={styles.group}>
      {group.label ? <h2 className={styles.groupLabel}>{group.label}</h2> : null}
      <ul className={styles.list}>
        {group.notes.map((note) => {
          const isOpen = open === note.id;
          const item = note.item;
          const href = item ? savedItemHref(item, locale) : null;
          return <li key={note.id} className={styles.item} data-open={isOpen}>
            <button type="button" className={`${styles.itemButton} ${styles.noteButton}`} style={{ width: "100%" }} aria-expanded={isOpen}
              onClick={() => { setOpen(isOpen ? null : note.id); setEditing(false); }}>
              <span className={styles.noteText}>{note.body}</span>
              <span className={styles.noteMeta}>
                {note.toResearch ? <span className={styles.badge} data-tone="ask">{vi ? "Cần tìm hiểu" : "To look up"}</span> : null}
                {item?.text ? <span lang="zh" className={`${styles.badge} ${styles.han}`}>{item.text}</span> : null}
                <span className={styles.muted}>{day(note)}</span>
                <span className={styles.noteToggle}>{isOpen ? (vi ? "Thu gọn" : "Show less") : (vi ? "Xem đầy đủ" : "Read in full")}
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 12 12"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" /></svg>
                </span>
              </span>
            </button>
            {isOpen ? <div className={styles.itemMore}>
              {editing ? null : <p className={styles.noteFull}>{note.body}</p>}
              {editing ? <NoteForm locale={locale} choices={choices} busy={busy} note={note} submitLabel={vi ? "Lưu" : "Save"}
                onCancel={() => setEditing(false)}
                onSubmit={async (draft) => {
                  if (await write(() => editNote(note.id, draft), vi ? "Đã lưu thay đổi." : "Changes saved.")) setEditing(false);
                }} />
                : <>
                  {item && !item.text ? <p className={styles.muted}>{vi
                    ? "Bài liên quan đang được chỉnh sửa và sẽ hiện lại khi được đăng." : "The related lesson is being edited and will return when it is back."}</p> : null}
                  <div className={styles.itemActions}>
                    <button type="button" className={styles.textButton} disabled={busy} onClick={() => setEditing(true)}>{vi ? "Sửa" : "Edit"}</button>
                    <button type="button" className={styles.textButton} disabled={busy}
                      onClick={() => { void write(() => markNote(note.id, { to_research: !note.toResearch }), vi ? "Đã cập nhật." : "Updated."); }}>
                      {note.toResearch ? (vi ? "Đã tìm hiểu xong" : "Done looking up") : (vi ? "Cần tìm hiểu thêm" : "Look up later")}</button>
                    <button type="button" className={styles.textButton} disabled={busy}
                      onClick={() => { void write(() => markNote(note.id, { pinned: !note.pinned }), vi ? "Đã cập nhật." : "Updated."); }}>
                      {note.pinned ? (vi ? "Bỏ ghim" : "Unpin") : (vi ? "Ghim lên đầu" : "Pin to top")}</button>
                    {item?.text && filter.about !== itemKey(item) ? <button type="button" className={styles.textButton}
                      onClick={() => change({ ...ALL, about: itemKey(item) })}>{vi ? "Mọi ghi chú về" : "All notes about"}&nbsp;<span lang="zh">{item.text}</span></button> : null}
                    {href ? <Link className={styles.textButton} href={href} prefetch={false}>{vi ? "Xem bài" : "Open lesson"}</Link> : null}
                    <button type="button" className={styles.textButton} style={{ color: "var(--status-danger)" }} disabled={busy}
                      onClick={() => { void remove(note); }}>{vi ? "Xóa" : "Delete"}</button>
                    {note.body.length > 400 ? <button type="button" className={`${styles.textButton} ${styles.end}`}
                      onClick={() => setOpen(null)}>{vi ? "Thu gọn" : "Show less"}</button> : null}
                  </div>
                </>}
            </div> : null}
          </li>;
        })}
      </ul>
    </section> : null)}

    <Pager locale={locale} total={found.length} page={page} top={top} onPage={(next) => { setPage(next); setOpen(null); setEditing(false); }} />
    {notes.length > 0 && found.length === 0 ? <p className={styles.muted}>{vi ? "Không có ghi chú nào phù hợp." : "No matching notes."}</p> : null}
  </>;
}

function NoteForm({ locale, choices, busy, note, submitLabel, onCancel, onSubmit }: {
  locale: AccountLocale; choices: Map<string, Choice>; busy: boolean; note?: LearnerNote; submitLabel: string;
  onCancel: () => void; onSubmit: (draft: NoteDraft) => Promise<void>;
}) {
  const vi = locale === "vi";
  const [body, setBody] = useState(note?.body ?? "");
  const [about, setAbout] = useState(note?.item ? itemKey(note.item) : "");
  const [toResearch, setToResearch] = useState(note?.toResearch ?? false);

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = cleanNote(body);
    if (!clean) return;
    // A note about a lesson that is being edited keeps its link even though it is not in the list.
    const item = choices.get(about)?.item ?? (about && note?.item ? { kind: note.item.kind, id: note.item.id } : null);
    void onSubmit({ body: clean, item, toResearch });
  }
  return <form className={styles.form} onSubmit={submit}>
    <textarea className={styles.textarea} rows={4} value={body} maxLength={NOTE_MAX} required autoFocus
      onChange={(event) => setBody(event.target.value)}
      aria-label={vi ? "Nội dung ghi chú" : "Note"} placeholder={vi ? "Bạn vừa phát hiện điều gì?" : "What did you just notice?"} />
    <div className={styles.row}>
      <select className={styles.select} value={about} onChange={(event) => setAbout(event.target.value)}
        aria-label={vi ? "Ghi chú về mục nào" : "What the note is about"}>
        <option value="">{vi ? "Không gắn với mục nào" : "Not about a saved item"}</option>
        {about && !choices.has(about) ? <option value={about}>{vi ? "Bài đang chỉnh sửa" : "Lesson being edited"}</option> : null}
        {[...choices].map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <label className={styles.check}><input type="checkbox" checked={toResearch} onChange={(event) => setToResearch(event.target.checked)} />
        {vi ? "Cần tìm hiểu thêm" : "Look this up later"}</label>
      <div className={`${styles.row} ${styles.end}`}>
        <button type="button" className={styles.secondary} disabled={busy} onClick={onCancel}>{vi ? "Hủy" : "Cancel"}</button>
        <button type="submit" className={styles.primary} disabled={busy || !cleanNote(body)}>{submitLabel}</button>
      </div>
    </div>
  </form>;
}
