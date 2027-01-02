/** Where a visit came from, for the daily totals in Admin. Reads only the address that brought the visitor. */
export const SITES: Record<string, RegExp> = {
  google: /(^|\.)google\./u, bing: /(^|\.)bing\.com$/u, facebook: /(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/u,
  instagram: /(^|\.)instagram\.com$/u, reddit: /(^|\.)reddit\.com$/u, youtube: /(^|\.)(youtube\.com|youtu\.be)$/u,
  tiktok: /(^|\.)tiktok\.com$/u, zalo: /(^|\.)(zalo\.me|zaloapp\.com)$/u,
};

export type VisitSource = { p_source: string; p_post: string };

/** Null when the visitor only moved within yunchinese.com, which is not a new visit. */
export function visitSource(address: string, referrer: string): VisitSource | null {
  const query = new URL(address).searchParams;
  const p_post = (query.get("utm_campaign") ?? "").slice(0, 40), named = (query.get("utm_source") ?? "").toLowerCase();
  if (named) return { p_source: Object.hasOwn(SITES, named) ? named : "other", p_post };
  if (!referrer) return { p_source: "direct", p_post };
  // Apps give an address such as android-app://com.google.android.gm, whose host is a package name.
  const { hostname, protocol } = new URL(referrer);
  if (/(^|\.)yunchinese\.com$/u.test(hostname)) return null;
  const found = protocol.startsWith("http") ? Object.keys(SITES).find(name => SITES[name].test(hostname)) : undefined;
  return { p_source: found ?? "other", p_post };
}
