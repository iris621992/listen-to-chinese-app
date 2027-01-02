"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { IDLE_MS, isBot, pageKind, signupStep, vietnamDay, visitAt, VISIT_ENDS_MS, type Visit } from "@/lib/siteVisit";
import { visitChoice, visitsMeasured } from "@/lib/visitChoice";
import { usePagePath } from "./usePageAddress";
import styles from "./SiteVisit.module.css";

const VISIT = "yunchinese.visit", LAST_DAY = "yunchinese.last-day";
/** What a person does and a page cannot do by itself. Scrolling also happens by script, so its causes are listed. */
const USE = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
/** 32 hexadecimal digits, which the database reads as a uuid. crypto.randomUUID is missing in older phones. */
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
type Count = { a: string; l: string; o: number; ms: number };

/**
 * Measures which parts of the site are used and for how long, for Admin. It sends what happened since the last time it
 * sent something, and nothing about the visitor. A failure is ignored: pages never wait for it.
 */
function measure() {
  const bot = isBot(navigator.userAgent, navigator.webdriver);
  let visit: Visit, human = false, used = Date.now(), from = used, sent = 0, shown = false;
  let page: Count | undefined, counts: Count[] = [];
  const steps = new Set<string>();

  const stored = (name: string) => JSON.parse(localStorage.getItem(name) ?? "null") as unknown;
  function start(now: number) {
    const lastDay = stored(LAST_DAY);
    visit = visitAt(stored(VISIT), typeof lastDay === "number" ? lastDay : null, now, newId);
    localStorage.setItem(VISIT, JSON.stringify(visit));
  }
  /** Adds the time since the last call, unless the page was hidden or nobody used it. */
  function add(now: number) {
    if (page && document.visibilityState === "visible") page.ms += Math.max(0, Math.min(now, used + IDLE_MS) - from);
    from = now;
  }
  function send(now: number, always = false) {
    const pages = counts.map(({ a, l, o, ms }) => ({ a, l, o, s: Math.floor(ms / 1000) })).filter(({ o, s }) => o || s);
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!shown || !key || (!pages.length && !steps.size && !always)) return;
    // Parts of a second wait for the next time.
    for (const count of counts) { count.o = 0; count.ms %= 1000; }
    counts = page ? [page] : [];
    sent = now;
    visit = { ...visit, at: used };
    localStorage.setItem(VISIT, JSON.stringify(visit));
    void fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/record_site_visit_v1`, {
      method: "POST", keepalive: true, headers: { apikey: key, "content-type": "application/json" },
      body: JSON.stringify({ p_visit: visit.id, p_days_since: visit.daysSince, p_human: human, p_bot: bot, p_steps: [...steps], p_pages: pages }),
    }).catch(() => undefined);
    steps.clear();
  }
  /** After half an hour away, the same page opens a new visit, or joins the one another tab has begun. */
  function renew(now: number) {
    if (now - used < VISIT_ENDS_MS) return;
    add(now);
    send(now);
    human = false;
    start(now);
    if (page) page.o = 1;
  }

  function onUse(event: Event) {
    if (!event.isTrusted) return;
    try {
      const now = Date.now();
      renew(now);
      add(now);
      used = now;
      if (!human) {
        human = true;
        localStorage.setItem(LAST_DAY, String(vietnamDay(now)));
        // Even when everything else was sent before.
        send(now, true);
      } else if (now - sent > 60_000) send(now);
    } catch { /* Storage was blocked meanwhile. */ }
  }
  function onShow() {
    try {
      const now = Date.now();
      if (document.visibilityState === "visible") {
        from = now;
        if (shown) renew(now);
        shown = true;
        used = now;
      } else {
        // The browser already says "hidden", but the time until now was visible.
        if (page) page.ms += Math.max(0, Math.min(now, used + IDLE_MS) - from);
        from = now;
        send(now);
      }
    } catch { /* As above. */ }
  }

  start(used);
  shown = document.visibilityState === "visible";
  for (const name of USE) addEventListener(name, onUse, { passive: true, capture: true });
  document.addEventListener("visibilitychange", onShow);
  // Somebody who opens a page and does nothing is counted apart, as not clear.
  const first = setTimeout(() => { add(Date.now()); send(Date.now()); }, bot ? 0 : 5000);
  return {
    open(path: string) {
      const now = Date.now(), { area, lesson } = pageKind(path), step = signupStep(path, new URLSearchParams(location.search));
      add(now);
      page = counts.find(({ a, l }) => a === area && l === lesson);
      if (!page) counts.push(page = { a: area, l: lesson, o: 0, ms: 0 });
      page.o++;
      if (step) steps.add(step);
      if (sent) send(now);
    },
    stop() {
      clearTimeout(first);
      for (const name of USE) removeEventListener(name, onUse, { capture: true });
      document.removeEventListener("visibilitychange", onShow);
    },
  };
}

const neverChanges = () => () => {};

export function SiteVisit() {
  const path = usePagePath(), measuring = useRef<ReturnType<typeof measure> | null>(null);
  const choice = useSyncExternalStore(neverChanges, visitChoice, () => null);
  useEffect(() => {
    try {
      if (visitsMeasured()) measuring.current = measure();
    } catch { /* Storage is blocked. The visit is then not measured. */ }
    return () => { measuring.current?.stop(); measuring.current = null; };
  }, []);
  useEffect(() => {
    try { measuring.current?.open(path); } catch { /* As above. */ }
  }, [path]);
  return choice ? <p className={styles.choice} role="status" lang="vi">{choice === "tat"
    ? "Từ giờ, lượt xem trên trình duyệt này không tính vào Thống kê." : "Lượt xem trên trình duyệt này được tính lại vào Thống kê."}</p> : null;
}
