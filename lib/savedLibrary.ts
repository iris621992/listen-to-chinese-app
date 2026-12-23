import type { AccountLocale } from "./auth/accountLocale";

export type SavedKind = "vocabulary" | "character";
export type SavedItem = {
  kind: SavedKind;
  /** The permanent identifier the save is bound to. */
  id: string;
  /** Identifier used in the lesson's address; null while the lesson is not published. */
  page: string | null;
  text: string | null;
  pinyin: string | null;
  meaning: string | null;
  savedAt: string;
  collections: string[];
  available: boolean;
};
export type Collection = { id: string; name: string };
export type SavedLibrary = { items: SavedItem[]; collections: Collection[] };

/** Where each family keeps its saves. Collections ("folders" in the database) are shared. */
export const SAVED_STORAGE = {
  vocabulary: {
    saved: "saved_library_vocabulary",
    members: "saved_library_vocabulary_folder_items",
    key: "lexical_entry_id",
  },
  character: {
    saved: "saved_library_characters",
    members: "saved_library_character_folder_items",
    key: "character_key",
  },
} as const;

export const COLLECTION_NAME_MAX = 80;

export function cleanCollectionName(value: string): string | null {
  const name = value.trim().replace(/\s+/g, " ");
  return name && name.length <= COLLECTION_NAME_MAX ? name : null;
}

const text = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;

export function parseSavedItems(data: unknown): SavedItem[] | null {
  if (!Array.isArray(data)) return null;
  return data.flatMap((row): SavedItem[] => {
    const id = text(row?.id);
    const kind = row?.kind;
    if (!id || (kind !== "vocabulary" && kind !== "character")) return [];
    const page = text(row.page);
    const available = row.available === true && page !== null && text(row.text) !== null;
    return [{
      kind, id, available,
      page: available ? page : null,
      text: text(row.text),
      pinyin: text(row.pinyin),
      meaning: text(row.meaning),
      savedAt: text(row.saved_at) ?? "",
      collections: Array.isArray(row.collections)
        ? row.collections.filter((value: unknown) => typeof value === "string") : [],
    }];
  });
}

export function savedItemHref(item: Pick<SavedItem, "kind" | "page">, locale: AccountLocale): string | null {
  if (!item.page) return null;
  const family = item.kind === "vocabulary" ? "vocabulary" : "characters";
  return `/knowledge/${family}/${encodeURIComponent(item.page)}${locale === "vi" ? "?uiLang=vi" : ""}`;
}

/** Lower case without tone marks, so "xue", "Xué" and "tieng" all match what a learner types. */
export const plainText = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const compact = (value: string) => plainText(value).replace(/\s+/g, "");

export type SavedFilter = {
  query: string;
  kind: SavedKind | "all";
  /** A collection id, "all", or "none" for items that are in no collection. */
  collection: string;
  sort: "new" | "pinyin";
};

export function filterSavedItems(items: SavedItem[], filter: SavedFilter): SavedItem[] {
  const needle = plainText(filter.query.trim());
  const found = items.filter((item) =>
    (filter.kind === "all" || item.kind === filter.kind)
    && (filter.collection === "all"
      || (filter.collection === "none" ? item.collections.length === 0 : item.collections.includes(filter.collection)))
    && (!needle
      || plainText(item.text ?? "").includes(needle)
      || compact(item.pinyin ?? "").includes(compact(needle))
      || plainText(item.meaning ?? "").includes(needle)));
  if (filter.sort === "new") return found;
  return [...found].sort((a, b) => Number(!a.pinyin) - Number(!b.pinyin)
    || compact(a.pinyin ?? "").localeCompare(compact(b.pinyin ?? ""), "en")
    || (a.pinyin ?? "").localeCompare(b.pinyin ?? "", "zh"));
}

export type SavedGroup = { key: string; label: string; items: SavedItem[] };

export function groupSavedItems(
  items: SavedItem[], sort: SavedFilter["sort"], locale: AccountLocale, now: Date,
): SavedGroup[] {
  const vi = locale === "vi";
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const label = (item: SavedItem) => {
    if (sort === "pinyin") {
      const letter = compact(item.pinyin ?? "").charAt(0).toUpperCase();
      return /[A-Z]/.test(letter) ? letter : (vi ? "Khác" : "Other");
    }
    const saved = new Date(item.savedAt);
    if (Number.isNaN(saved.getTime())) return vi ? "Trước đây" : "Earlier";
    if (saved.getTime() >= midnight) return vi ? "Hôm nay" : "Today";
    if (saved.getTime() >= midnight - 6 * 86_400_000) return vi ? "7 ngày qua" : "Last 7 days";
    return vi ? `Tháng ${saved.getMonth() + 1}/${saved.getFullYear()}`
      : saved.toLocaleDateString("en", { month: "long", year: "numeric" });
  };
  const groups: SavedGroup[] = [];
  for (const item of items) {
    const name = label(item);
    const last = groups[groups.length - 1];
    if (last?.label === name) last.items.push(item);
    else groups.push({ key: `${groups.length}-${name}`, label: name, items: [item] });
  }
  return groups;
}

/** "3 từ vựng · 1 Hán tự" */
export function describeMix(items: SavedItem[], locale: AccountLocale): string {
  const words = items.filter((item) => item.kind === "vocabulary").length;
  const characters = items.length - words;
  const vi = locale === "vi";
  const parts = [
    words ? (vi ? `${words} từ vựng` : `${words} ${words === 1 ? "word" : "words"}`) : "",
    characters ? (vi ? `${characters} Hán tự` : `${characters} ${characters === 1 ? "character" : "characters"}`) : "",
  ].filter(Boolean);
  return parts.join(" · ") || (vi ? "Chưa có mục nào" : "Nothing here yet");
}

/** Columns a learner can leave out of the download. The Chinese itself is always there. */
export const DOWNLOAD_COLUMNS = ["pinyin", "meaning", "type", "collections", "savedOn"] as const;
export type DownloadColumn = (typeof DOWNLOAD_COLUMNS)[number];
const COLUMN_NAMES: Record<AccountLocale, Record<DownloadColumn, string>> = {
  vi: { pinyin: "Pinyin", meaning: "Nghĩa", type: "Loại", collections: "Bộ sưu tập", savedOn: "Ngày lưu" },
  en: { pinyin: "Pinyin", meaning: "Meaning", type: "Type", collections: "Collections", savedOn: "Saved on" },
};
export const downloadColumnName = (column: DownloadColumn, locale: AccountLocale) => COLUMN_NAMES[locale][column];

/** Spreadsheet file (CSV with a byte order mark, which Excel needs to read Chinese and Vietnamese). */
export function csvFile(rows: string[][]): string {
  const cell = (value: string) => {
    // A leading = + - @ would be run as a formula by spreadsheet programs.
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return "\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

export function savedItemsCsv(
  items: SavedItem[], collections: Collection[], locale: AccountLocale, chosen: readonly DownloadColumn[] = DOWNLOAD_COLUMNS,
): string {
  const vi = locale === "vi";
  const names = new Map(collections.map((collection) => [collection.id, collection.name]));
  const read: Record<DownloadColumn, (item: SavedItem) => string> = {
    pinyin: (item) => item.pinyin ?? "",
    meaning: (item) => item.meaning ?? "",
    type: (item) => item.kind === "vocabulary" ? (vi ? "Từ vựng" : "Word") : (vi ? "Hán tự" : "Character"),
    collections: (item) => item.collections.flatMap((id) => names.get(id) ?? []).join("; "),
    savedOn: (item) => item.savedAt.slice(0, 10),
  };
  const columns = DOWNLOAD_COLUMNS.filter((column) => chosen.includes(column));
  return csvFile([
    [vi ? "Chữ Hán" : "Chinese", ...columns.map((column) => downloadColumnName(column, locale))],
    ...items.map((item) => [
      item.text ?? (vi ? "Tạm thời không khả dụng" : "Temporarily unavailable"),
      ...columns.map((column) => read[column](item)),
    ]),
  ]);
}
