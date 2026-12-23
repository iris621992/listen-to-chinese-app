"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { AccountLocale } from "@/lib/auth/accountLocale";
import { PAGE_SIZE, pageCount, pageNumbers } from "@/lib/pages";
import styles from "./Account.module.css";

export default function Pager({ locale, total, page, onPage, top }: {
  locale: AccountLocale; total: number; page: number; onPage: (page: number) => void;
  /** Scrolled into view after a page change, so reading starts at the top of the new page. */
  top: RefObject<HTMLElement | null>;
}) {
  const vi = locale === "vi";
  const last = pageCount(total);
  const turned = useRef(false);
  // After the new rows are in place; scrolling earlier would land by the old rows' heights.
  useEffect(() => {
    if (!turned.current) return;
    turned.current = false;
    top.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [page, top]);
  if (last === 1) return null;
  function go(next: number) {
    turned.current = next !== page;
    onPage(next);
  }
  return <nav className={styles.pager} aria-label={vi ? "Trang" : "Pages"}>
    <button type="button" className={styles.pageNumber} disabled={page === 1} onClick={() => go(page - 1)}
      aria-label={vi ? "Trang trước" : "Previous page"}>‹</button>
    {pageNumbers(page, last).map((number, index) => number === null
      ? <span key={`gap-${index}`} className={styles.muted} aria-hidden="true">…</span>
      : <button key={number} type="button" className={styles.pageNumber} aria-current={number === page ? "page" : undefined}
        aria-label={vi ? `Trang ${number}` : `Page ${number}`} onClick={() => go(number)}>{number}</button>)}
    <button type="button" className={styles.pageNumber} disabled={page === last} onClick={() => go(page + 1)}
      aria-label={vi ? "Trang sau" : "Next page"}>›</button>
    <span className={styles.muted} role="status">{vi
      ? `Đang xem ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} trên ${total}`
      : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total}`}</span>
  </nav>;
}
