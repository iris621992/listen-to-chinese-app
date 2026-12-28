const LEADING_PINYIN = /^\s*([\p{Script=Latin}\p{M}'’]+(?:\s*\/\s*[\p{Script=Latin}\p{M}'’]+)*)\s*·\s*/u;
const TONE_MARK = /[\u0300\u0301\u0304\u030c]/u;

/**
 * Measure-word notes are authored as "dào · explanation". Split off the
 * pinyin so it can sit beside the Chinese; any other note is left as written.
 */
export function splitClassifierNote(note: string | null): {
  pinyin: string | null;
  explanation: string | null;
} {
  if (!note) return { pinyin: null, explanation: null };
  const match = LEADING_PINYIN.exec(note);
  if (!match || !TONE_MARK.test(match[1].normalize("NFD"))) {
    return { pinyin: null, explanation: note };
  }
  return { pinyin: match[1], explanation: note.slice(match[0].length).trim() || null };
}
