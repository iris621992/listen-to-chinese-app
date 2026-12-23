import type { AccountLocale } from "./auth/accountLocale";
import { plainText, type SavedKind } from "./savedLibrary.ts";

export type NoteItem = { kind: SavedKind; id: string };
export type LearnerNote = {
  id: string;
  body: string;
  /** The word or character the note is about, by permanent identifier. */
  item: (NoteItem & { text: string | null; pinyin: string | null; page: string | null }) | null;
  toResearch: boolean;
  pinned: boolean;
  createdAt: string;
};

export const NOTE_MAX = 2000;

const text = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;

export function cleanNote(value: string): string | null {
  const body = value.trim();
  return body && body.length <= NOTE_MAX ? body : null;
}

export function parseNotes(data: unknown): LearnerNote[] | null {
  if (!Array.isArray(data)) return null;
  return data.flatMap((row): LearnerNote[] => {
    const id = text(row?.id);
    const body = text(row?.body);
    if (!id || !body) return [];
    const itemId = text(row.item_id);
    const kind = row.item_kind;
    return [{
      id, body,
      item: itemId && (kind === "vocabulary" || kind === "character")
        ? { kind, id: itemId, text: text(row.item_text), pinyin: text(row.item_pinyin), page: text(row.item_page) } : null,
      toResearch: row.to_research === true,
      pinned: row.pinned === true,
      createdAt: text(row.created_at) ?? "",
    }];
  });
}

export const itemKey = (item: NoteItem) => `${item.kind}:${item.id}`;

const monthOf = (note: LearnerNote) => {
  const date = new Date(note.createdAt);
  return Number.isNaN(date.getTime()) ? "" : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

export function monthName(month: string, locale: AccountLocale): string {
  const [year, number] = month.split("-").map(Number);
  if (!year || !number) return locale === "vi" ? "Trước đây" : "Earlier";
  return locale === "vi" ? `Tháng ${number}/${year}`
    : new Date(year, number - 1, 1).toLocaleDateString("en", { month: "long", year: "numeric" });
}

/** Months that have notes, newest first, in the learner's own time zone. */
export const noteMonths = (notes: LearnerNote[]) => [...new Set(notes.map(monthOf))].filter(Boolean).sort().reverse();

export type NoteFilter = {
  query: string;
  /** "all", a family, "free" for notes about nothing in particular, or one item ("character:…"). */
  about: string;
  /** "all" or "2026-12". */
  month: string;
  mark: "all" | "research" | "pinned";
};

/** Matching notes, pinned ones first, otherwise in the order given (newest first). */
export function filterNotes(notes: LearnerNote[], filter: NoteFilter): LearnerNote[] {
  const needle = plainText(filter.query.trim());
  const found = notes.filter((note) =>
    (filter.about === "all"
      || (filter.about === "free" ? !note.item
        : note.item !== null && (note.item.kind === filter.about || itemKey(note.item) === filter.about)))
    && (filter.month === "all" || monthOf(note) === filter.month)
    && (filter.mark === "all" || (filter.mark === "research" ? note.toResearch : note.pinned))
    && (!needle
      || plainText(`${note.body} ${note.item?.text ?? ""}`).includes(needle)
      || plainText(note.item?.pinyin ?? "").replace(/\s+/g, "").includes(needle.replace(/\s+/g, ""))));
  return [...found.filter((note) => note.pinned), ...found.filter((note) => !note.pinned)];
}

export type NoteGroup = { key: string; label: string; notes: LearnerNote[] };

export function groupNotes(notes: LearnerNote[], locale: AccountLocale, now: Date): NoteGroup[] {
  const vi = locale === "vi";
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const groups: NoteGroup[] = [];
  for (const note of notes) {
    const at = new Date(note.createdAt).getTime();
    const month = monthOf(note);
    const label = note.pinned ? (vi ? "Đã ghim" : "Pinned")
      : at >= today ? (vi ? "Hôm nay" : "Today")
        : at >= yesterday ? (vi ? "Hôm qua" : "Yesterday")
          : month === thisMonth ? (vi ? `Trước đó trong tháng ${now.getMonth() + 1}` : "Earlier this month")
            : monthName(month, locale);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.notes.push(note);
    else groups.push({ key: `${groups.length}-${label}`, label, notes: [note] });
  }
  return groups;
}
