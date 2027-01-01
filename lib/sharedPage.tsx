import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { sharedPageQuery } from "@/lib/sharedPages";
import { aReadFailed } from "@/lib/supabase/readFailures";

/**
 * Makes a kept page with the ordinary page's own code. When the database could not be read nothing is kept:
 * the copy readers already have stays, and without one the next visit tries again.
 */
export async function sharedPage(context: string, page: (query: Promise<Record<string, string>>) => Promise<ReactNode>) {
  const query = sharedPageQuery(context);
  if (!query) notFound();
  const made = await page(Promise.resolve(query));
  if (aReadFailed()) throw new Error("The published content could not be read, so this page is not kept.");
  return made;
}
