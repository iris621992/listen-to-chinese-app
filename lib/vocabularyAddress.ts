const PUBLIC_ID = /^vocab_[a-f0-9]{64}$/u;
const LIMIT = 100;

export type WordAtAddress =
  | { status: "FOUND"; publicId: string }
  /** SEVERAL: different published words are written this way. */
  | { status: "SEVERAL" | "NOT_FOUND" | "DATABASE_ERROR" };

/** The published word an address names, by its permanent id or by how it is written. */
export async function findWordAtAddress(address: string): Promise<WordAtAddress> {
  if (PUBLIC_ID.test(address)) return { status: "FOUND", publicId: address };
  if (!address || address.length > 80) return { status: "NOT_FOUND" };
  try {
    const { createServerSupabaseClient } = await import("@/lib/supabase/server");
    // The written search lists exact matches first, then longer words that contain the text.
    const { data, error } = await createServerSupabaseClient({ shared: true }).rpc("get_public_vocabulary_entries", {
      p_query: address, p_locale_code: "en", p_fallback_locale_code: "en",
      p_limit: LIMIT, p_offset: 0, p_search_scope: "written", p_search_locale_codes: ["en", "vi"],
    });
    const items: unknown = data?.items;
    if (error || !Array.isArray(items)) return { status: "DATABASE_ERROR" };
    const ids = new Set(items.filter((item) => typeof item?.display_form === "string"
      && item.display_form.normalize("NFC").trim() === address && PUBLIC_ID.test(item.public_id)).map((item) => item.public_id as string));
    if (ids.size > 1) return { status: "SEVERAL" };
    const [publicId] = ids;
    return publicId ? { status: "FOUND", publicId } : { status: "NOT_FOUND" };
  } catch {
    return { status: "DATABASE_ERROR" };
  }
}
