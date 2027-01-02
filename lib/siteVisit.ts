/** What the Statistics section of Admin measures. Plain functions; components/SiteVisit.tsx does the measuring. */
import { readAddress } from "./lessonAddress.ts";

/** A visit ends after this long without use. */
export const VISIT_ENDS_MS = 30 * 60_000;
/** A page left open without a touch stops counting as being read. */
export const IDLE_MS = 3 * 60_000;

/** `daysSince` is null on the browser's first visit. The id is random and made for this visit alone. */
export type Visit = Readonly<{ id: string; at: number; daysSince: number | null }>;
export type PageKind = Readonly<{ area: string; lesson: string }>;

/** The number of a day in Vietnam, which is how Admin counts days. */
export const vietnamDay = (now: number) => Math.floor((now + 7 * 3_600_000) / 86_400_000);

/** The visit that is going on, or a new one. `lastDay` is the day on which this browser was last used here. */
export function visitAt(stored: unknown, lastDay: number | null, now: number, newId: () => string): Visit {
  const kept = stored as Partial<Visit> | null;
  if (typeof kept?.id === "string" && typeof kept.at === "number" && kept.at <= now && now - kept.at < VISIT_ENDS_MS) {
    return { id: kept.id, at: now, daysSince: typeof kept.daysSince === "number" ? kept.daysSince : null };
  }
  return { id: newId(), at: now, daysSince: lastDay === null ? null : Math.min(3650, Math.max(0, vietnamDay(now) - lastDay)) };
}

const ACCOUNT = new Set(["account", "login", "signup", "forgot-password", "reset-password"]);

/** Which part of the site an address belongs to, and the lesson it shows, if any. */
export function pageKind(path: string): PageKind {
  const [first = "", family = "", last = ""] = path.split("/").slice(1);
  if (!first) return { area: "home", lesson: "" };
  if (ACCOUNT.has(first)) return { area: "account", lesson: "" };
  if (first === "practice") return { area: "practice", lesson: "" };
  if (first !== "knowledge") return { area: "other", lesson: "" };
  if (!["vocabulary", "characters", "grammar"].includes(family)) return { area: "knowledge", lesson: "" };
  return { area: family, lesson: last && last !== "all" ? readAddress(last).slice(0, 80) : "" };
}

/** The step towards an account that an address stands for. */
export function signupStep(path: string, query: URLSearchParams): string | null {
  if (path === "/signup") return "signup_open";
  return path === "/login" && query.get("check_email") === "1" ? "signup_sent" : null;
}

/** Says so itself, or is run by a program. Cubot is a make of phone. */
export const isBot = (agent: string, automated: boolean) => automated || /(?<!cu)bot\b|crawl|spider|slurp|headless|lighthouse|facebookexternalhit/iu.test(agent);
