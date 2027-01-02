/** Where the person who makes an account first came from. Admin needs it to see which promotion brings learners. */
import { SITES, type VisitSource } from "./visitSource.ts";

const KEY = "yunchinese.came-from";
const KEPT_DAYS = 90;
type Kept = { source: string; post: string; day: number };

/** Keeps the first known site for 90 days. "direct" says nothing, so a later known site replaces it. */
export function keptSource(stored: unknown, visit: VisitSource, day: number): Kept {
  const kept = stored as Partial<Kept> | null;
  if (kept && typeof kept.source === "string" && typeof kept.post === "string" && typeof kept.day === "number"
    && day - kept.day < KEPT_DAYS && (kept.source !== "direct" || visit.p_source === "direct")) return kept as Kept;
  return { source: visit.p_source, post: visit.p_post, day };
}

export function rememberSource(visit: VisitSource, day: number) {
  localStorage.setItem(KEY, JSON.stringify(keptSource(JSON.parse(localStorage.getItem(KEY) ?? "null"), visit, day)));
}

/** "facebook" or "facebook b1234abcd", for the sign-up form. */
export function readSource(): string {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null;
    return kept ? `${kept.source} ${kept.post}`.trim() : "";
  } catch {
    return "";
  }
}

/** What the account keeps. The form can be changed by whoever sends it, so only known values pass. */
export function signupSourceData(value: string): Record<string, string> {
  const [source = "", post = ""] = value.split(" ");
  if (source !== "direct" && source !== "other" && !Object.hasOwn(SITES, source)) return {};
  return { signup_source: source, ...(/^[bc][0-9a-z]{8}$/u.test(post) ? { signup_post: post } : {}) };
}
