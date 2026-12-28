import { createServerSupabaseClient } from "@/lib/supabase/server";

const characterKey = /^character_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type CharacterResult = {
  character_key: string;
  primary_glyph: string;
  pinyin: string[];
};

export async function searchPublishedCharacters(query: string, scope: string) {
  const result = await createServerSupabaseClient().rpc("search_published_hanzi_characters_v2", {
    query_text: query.normalize("NFC"),
    search_scope: scope,
  });
  return {
    items: (result.data ?? []) as CharacterResult[],
    unavailable: Boolean(result.error),
  };
}

export async function readPublishedCharacter(key: string) {
  if (!characterKey.test(key)) return null;
  const { data, error } = await createServerSupabaseClient({ shared: true }).from("hanzi_character_current_publications_v2")
    .select("revision, lesson").eq("character_key", key).maybeSingle();
  if (error) throw new Error("Could not load the published character.");
  if (!data?.lesson || typeof data.lesson !== "object" || Array.isArray(data.lesson)
    || !Number.isSafeInteger(data.revision) || data.revision < 1) return null;

  const { character, relations, draft_presentation: rawPresentation } = data.lesson as Record<string, unknown>;
  const presentation = rawPresentation && typeof rawPresentation === "object" && !Array.isArray(rawPresentation)
    ? rawPresentation as Record<string, unknown> : {};
  return {
    revision: data.revision as number,
    lesson: { character, relations, draft_presentation: {
      writing_groups: presentation.writing_groups,
      related_markdown: presentation.related_markdown,
    } },
  };
}
