"use client";

import { useEffect } from "react";
import { rememberSource } from "@/lib/signupSource";
import { vietnamDay } from "@/lib/siteVisit";
import { visitsMeasured } from "@/lib/visitChoice";
import { visitSource } from "@/lib/visitSource";

const COUNTED = "yunchinese.visit-counted";

/**
 * Adds one to today's total for the site that brought the visitor, once per browser tab. Sends the name of that site
 * and the post that was clicked, nothing about the visitor. A failure is ignored: pages never wait for it.
 */
export function VisitCounter() {
  useEffect(() => {
    if (navigator.webdriver || !visitsMeasured()) return;
    try {
      if (sessionStorage.getItem(COUNTED)) return;
      sessionStorage.setItem(COUNTED, "1");
      const visit = visitSource(location.href, document.referrer);
      if (visit) rememberSource(visit, vietnamDay(Date.now()));
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (!visit || !key) return;
      void fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/record_marketing_visit_v1`, {
        method: "POST", keepalive: true, headers: { apikey: key, "content-type": "application/json" }, body: JSON.stringify(visit),
      }).catch(() => undefined);
    } catch {
      // Storage can be blocked. The visit is then not counted.
    }
  }, []);
  return null;
}
