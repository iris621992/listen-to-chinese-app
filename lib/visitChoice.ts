/**
 * The Owner's own browsers are left out of the numbers: Admin links to yunchinese.com/?thongke=tat, which is
 * remembered by this browser until ?thongke=bat.
 */
const SKIPPED = "yunchinese.visits-skipped";

export type VisitChoice = "tat" | "bat" | null;
export function visitChoice(): VisitChoice {
  const asked = new URLSearchParams(location.search).get("thongke");
  return asked === "tat" || asked === "bat" ? asked : null;
}

/** Whether visits are measured here: only on the real site, and not in a browser that was left out. */
export function visitsMeasured(): boolean {
  if (!/^(www\.)?yunchinese\.com$/u.test(location.hostname)) return false;
  try {
    const choice = visitChoice();
    if (choice === "tat") localStorage.setItem(SKIPPED, "1");
    if (choice === "bat") localStorage.removeItem(SKIPPED);
    return localStorage.getItem(SKIPPED) === null;
  } catch {
    // Storage is blocked, so one person's visits could not be told apart. They are not measured.
    return false;
  }
}
