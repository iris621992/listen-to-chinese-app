export const PAGE_SIZE = 20;

export const pageCount = (items: number) => Math.max(1, Math.ceil(items / PAGE_SIZE));

/** Page numbers to offer: first, last and the ones around the current page; null marks a gap. */
export function pageNumbers(current: number, last: number): (number | null)[] {
  const wanted = [...new Set([1, current - 1, current, current + 1, last])].filter((page) => page >= 1 && page <= last);
  return wanted.flatMap((page, index) => {
    const skipped = page - (wanted[index - 1] ?? 0) - 1;
    // A gap of one page is shown as that page: "…" would take the same room.
    return skipped > 1 ? [null, page] : skipped === 1 ? [page - 1, page] : [page];
  });
}
