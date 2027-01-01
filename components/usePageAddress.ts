"use client";

import { useSyncExternalStore } from "react";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { sharedPageQuery, visiblePath } from "@/lib/sharedPages";

const neverChanges = () => () => {};

/**
 * The query of this page's address. A page kept for every reader (lib/sharedPages.ts) is made without one, so until
 * the browser takes over, the answer comes from the language choices the page was made for.
 */
export function usePageQuery(): URLSearchParams {
  const params = useSearchParams();
  const context = useParams()?.context;
  const inBrowser = useSyncExternalStore(neverChanges, () => true, () => false);
  const made = inBrowser || context === undefined ? null : sharedPageQuery(context);
  return made ? new URLSearchParams(made) : new URLSearchParams(params);
}

/** The path the reader sees in the address bar. */
export const usePagePath = () => visiblePath(usePathname());
