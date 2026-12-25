const TONES = /[\u0300\u0301\u0304\u030C]/gu;
/** The letter a pinyin reading is filed under. */
export const pinyinLetter = (pinyin: string) => pinyin.normalize("NFD").replace(TONES, "").trim().charAt(0).toUpperCase();

/** Page numbers around the current one, with gaps as null, so that long lists keep a short row. */
export function pageNumbers(current: number, total: number): (number | null)[] {
  const shown = [...new Set([1, current - 1, current, current + 1, total])].filter(page => page >= 1 && page <= total)
    .sort((left, right) => left - right);
  return shown.flatMap((page, index) => index && page - shown[index - 1] > 1 ? [null, page] : [page]);
}
