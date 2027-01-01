"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { type AccountLocale } from "@/lib/auth/accountLocale";
import {
  filterSavedItems, groupSavedItems, savedItemHref,
  type SavedFilter, type SavedItem, type SavedLibrary,
} from "@/lib/savedLibrary";
import { addToCollection, removeFromCollection, unsaveItems } from "@/lib/savedLibraryWrites";
import ItemNotes from "@/components/ItemNotes";
import { itemKey, type LearnerNote } from "@/lib/learnerNotes";
import { PAGE_SIZE, pageCount } from "@/lib/pages";
import Pager from "./Pager";
import { useLibraryWrite } from "./useLibraryWrite";
import styles from "./Account.module.css";

const keyOf: (item: SavedItem) => string = itemKey;
const neverChanges = () => () => {};

export default function SavedList({ locale, library, notes, initialQuery = "", collectionId }: {
  locale: AccountLocale;
  library: SavedLibrary;
  notes: LearnerNote[] | null;
  initialQuery?: string;
  /** Set when the list shows the inside of one collection. */
  collectionId?: string;
}) {
  const vi = locale === "vi";
  const router = useRouter();
  const [filter, setFilter] = useState<SavedFilter>({
    query: initialQuery, kind: "all", collection: collectionId ?? "all", sort: "new",
  });
  const [wantedPage, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const { write, busy, notice } = useLibraryWrite(locale);
  // "Today" depends on the learner's clock, so date headings appear once the page runs in the browser.
  const inBrowser = useSyncExternalStore(neverChanges, () => true, () => false);

  const scope = collectionId
    ? library.items.filter((item) => item.collections.includes(collectionId)) : library.items;
  const found = filterSavedItems(scope, filter);
  // Deleting the last item of the last page leads back to the page before it.
  const page = Math.min(wantedPage, pageCount(found.length));
  const shown = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const groups = inBrowser || filter.sort === "pinyin"
    ? groupSavedItems(shown, filter.sort, locale, new Date())
    : [{ key: "all", label: "", items: shown }];
  const picked = found.filter((item) => selected.has(keyOf(item)));
  const filtered = found.length !== scope.length;
  const noteCounts = new Map<string, number>();
  for (const note of notes ?? []) if (note.item) noteCounts.set(itemKey(note.item), (noteCounts.get(itemKey(note.item)) ?? 0) + 1);
  const names = new Map(library.collections.map((collection) => [collection.id, collection.name]));

  function change(next: Partial<SavedFilter>) {
    setFilter((before) => ({ ...before, ...next }));
    setPage(1);
    setSelected(new Set());
  }
  function toggle(item: SavedItem) {
    const next = new Set(selected);
    if (!next.delete(keyOf(item))) next.add(keyOf(item));
    setSelected(next);
  }
  async function add(items: SavedItem[], target: string) {
    const name = names.get(target);
    if (!name) return;
    if (await write(() => addToCollection(items, target), vi ? `Đã thêm vào bộ ${name}.` : `Added to ${name}.`)) {
      setSelected(new Set());
    }
  }
  async function removeHere(items: SavedItem[]) {
    if (!collectionId) return;
    if (await write(() => removeFromCollection(items, collectionId), vi
      ? "Đã bỏ khỏi bộ này. Mục vẫn còn trong Đã lưu." : "Removed from this collection. Still in Saved.")) setSelected(new Set());
  }
  async function unsave(items: SavedItem[]) {
    if (!window.confirm(vi
      ? `Bỏ lưu ${items.length === 1 ? items[0].text ?? "mục này" : `${items.length} mục`}? Mục cũng sẽ rời khỏi mọi bộ sưu tập.`
      : `Unsave ${items.length === 1 ? items[0].text ?? "this item" : `${items.length} items`}? This also removes it from every collection.`)) return;
    if (await write(() => unsaveItems(items), vi ? "Đã bỏ lưu." : "Removed from Saved.")) setSelected(new Set());
  }
  const addSelect = (items: SavedItem[]) => library.collections.length ? <select className={styles.select} value="" disabled={busy}
    aria-label={vi ? "Thêm vào bộ sưu tập" : "Add to a collection"}
    onChange={(event) => { void add(items, event.target.value); }}>
    <option value="">{vi ? "Thêm vào bộ sưu tập" : "Add to a collection"}</option>
    {library.collections.filter(({ id }) => id !== collectionId && !items.every((item) => item.collections.includes(id)))
      .map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
  </select> : null;

  return <>
    <div className={styles.row}>
      <input className={styles.input} type="search" value={filter.query} maxLength={80}
        onChange={(event) => change({ query: event.target.value })}
        aria-label={vi ? "Tìm trong danh sách" : "Search this list"}
        placeholder={vi ? "Tìm chữ Hán, pinyin hoặc nghĩa" : "Search Chinese, pinyin or meaning"} />
      <select className={styles.select} value={filter.sort} aria-label={vi ? "Sắp xếp" : "Sort"}
        onChange={(event) => change({ sort: event.target.value === "pinyin" ? "pinyin" : "new" })}>
        <option value="new">{vi ? "Mới lưu trước" : "Newest first"}</option>
        <option value="pinyin">{vi ? "Theo pinyin A–Z" : "Pinyin A–Z"}</option>
      </select>
      {!collectionId && library.collections.length ? <select className={styles.select} value={filter.collection}
        aria-label={vi ? "Lọc theo bộ sưu tập" : "Filter by collection"}
        onChange={(event) => change({ collection: event.target.value })}>
        <option value="all">{vi ? "Mọi bộ sưu tập" : "All collections"}</option>
        <option value="none">{vi ? "Chưa xếp vào bộ nào" : "In no collection"}</option>
        {library.collections.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select> : null}
    </div>
    <div className={styles.row}>
      {([["all", vi ? "Tất cả" : "All"], ["vocabulary", vi ? "Từ vựng" : "Words"], ["character", vi ? "Hán tự" : "Characters"]] as const)
        .map(([kind, label]) => <button key={kind} type="button" className={styles.chip} aria-pressed={filter.kind === kind}
          onClick={() => change({ kind })}>
          {label} {kind === "all" ? scope.length : scope.filter((item) => item.kind === kind).length}
        </button>)}
    </div>
    <div className={`${styles.between} ${styles.toolbar}`} data-selecting={picked.length > 0}>
      <div className={styles.row}>
        <strong role="status">{picked.length
          ? (vi ? `Đã chọn ${picked.length} mục` : `${picked.length} selected`)
          : filtered ? (vi ? `Tìm thấy ${found.length} mục` : `${found.length} found`)
            : (vi ? `${found.length} mục` : `${found.length} ${found.length === 1 ? "item" : "items"}`)}</strong>
        {found.length ? <button type="button" className={styles.textButton}
          onClick={() => setSelected(picked.length ? new Set() : new Set(found.map(keyOf)))}>
          {picked.length ? (vi ? "Bỏ chọn" : "Clear selection") : (vi ? `Chọn cả ${found.length} mục` : `Select all ${found.length}`)}
        </button> : null}
      </div>
      {picked.length ? <div className={styles.row}>
        {addSelect(picked)}
        {collectionId ? <button type="button" className={styles.secondary} disabled={busy}
          onClick={() => { void removeHere(picked); }}>{vi ? "Bỏ khỏi bộ này" : "Remove from collection"}</button> : null}
        <button type="button" className={styles.danger} disabled={busy}
          onClick={() => { void unsave(picked); }}>{vi ? "Bỏ lưu" : "Unsave"}</button>
      </div> : null}
    </div>
    {notice ? <p role={notice.ok ? "status" : "alert"} className={notice.ok ? styles.notice : styles.error}>{notice.text}</p> : null}

    <div ref={top} className={styles.listTop} />
    {groups.map((group) => group.items.length ? <section key={group.key} className={styles.group}>
      {group.label ? <h2 className={styles.groupLabel}>{group.label}</h2> : null}
      <ul className={styles.list}>
        {group.items.map((item) => {
          const key = keyOf(item);
          const isOpen = open === key;
          const href = savedItemHref(item, locale);
          const inCollections = item.collections.flatMap((id) => names.get(id) ?? []);
          const label = item.text ?? (vi ? "Tạm thời không khả dụng" : "Temporarily unavailable");
          return <li key={key} className={styles.item} data-open={isOpen} data-selected={selected.has(key)}>
            <div className={styles.itemRow}>
              <label className={styles.pick}><input type="checkbox" checked={selected.has(key)} onChange={() => toggle(item)}
                aria-label={vi ? `Chọn ${label}` : `Select ${label}`} /></label>
              <button type="button" className={styles.itemButton} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : key)}>
                {item.text ? <>
                  <span lang="zh" className={`${styles.itemHan} ${styles.han}`} data-long={item.text.length > 3}>{item.text}</span>
                  <span className={styles.itemText}>
                    <span className={styles.itemPinyin}>{item.pinyin}</span>
                    <span className={styles.itemMeaning}>{item.meaning}</span>
                  </span>
                </> : <span className={`${styles.itemText} ${styles.muted}`}>{label}</span>}
                <span className={styles.itemTags}>
                  {noteCounts.has(key) ? <span className={styles.badge}>{noteCounts.get(key)} {vi ? "ghi chú" : noteCounts.get(key) === 1 ? "note" : "notes"}</span> : null}
                  <span className={styles.kind} data-kind={item.kind}>{item.kind === "vocabulary" ? (vi ? "Từ vựng" : "Word") : (vi ? "Hán tự" : "Character")}</span>
                </span>
              </button>
            </div>
            {isOpen ? <div className={styles.itemMore}>
              {item.available ? null : <p className={styles.muted}>{vi
                ? "Bài này đang được chỉnh sửa. Mục đã lưu vẫn còn và sẽ hiện lại khi bài được đăng."
                : "This lesson is being edited. Your save is kept and will return when the lesson is back."}</p>}
              <p className={styles.muted}>{inCollections.length
                ? (vi ? "Trong bộ: " : "In: ") + inCollections.join(", ")
                : (vi ? "Chưa xếp vào bộ sưu tập nào" : "Not in any collection")}</p>
              <div className={styles.itemActions}>
                {href ? <Link className={styles.textButton} href={href} prefetch={false}>{vi ? "Xem bài" : "Open lesson"}</Link> : null}
                {notes ? <ItemNotes locale={locale} item={item} headword={item.text ?? undefined} className={styles.textButton}
                  onSaved={() => router.refresh()} /> : null}
                {collectionId ? <button type="button" className={styles.textButton} disabled={busy}
                  onClick={() => { void removeHere([item]); }}>{vi ? "Bỏ khỏi bộ này" : "Remove from collection"}</button> : null}
                <button type="button" className={styles.textButton} disabled={busy}
                  onClick={() => { void unsave([item]); }}>{vi ? "Bỏ lưu" : "Unsave"}</button>
                {addSelect([item])}
              </div>
            </div> : null}
          </li>;
        })}
      </ul>
    </section> : null)}

    <Pager locale={locale} total={found.length} page={page} top={top} onPage={(next) => { setPage(next); setOpen(null); }} />
    {found.length === 0 && scope.length > 0 ? <section className={styles.card}>
      <strong>{vi ? "Không tìm thấy mục nào phù hợp" : "No matching items"}</strong>
      <p className={styles.muted}>{vi ? "Thử từ khóa ngắn hơn, hoặc xem lại toàn bộ." : "Try a shorter search, or show everything again."}</p>
      <div><button type="button" className={styles.secondary}
        onClick={() => change({ query: "", kind: "all", collection: collectionId ?? "all" })}>{vi ? "Xóa bộ lọc" : "Clear filters"}</button></div>
    </section> : null}
  </>;
}
