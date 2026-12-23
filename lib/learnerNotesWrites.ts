import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import type { NoteItem } from "@/lib/learnerNotes";
import { currentUser } from "@/lib/savedLibraryWrites";

export type NoteDraft = { body: string; item: NoteItem | null; toResearch: boolean };
const link = (item: NoteItem | null) => ({ item_kind: item?.kind ?? null, item_id: item?.id ?? null });

export async function addNote({ body, item, toResearch }: NoteDraft) {
  const userId = await currentUser();
  const { error } = await getBrowserAuthClient().from("learner_notes")
    .insert({ user_id: userId, body, ...link(item), to_research: toResearch });
  if (error) throw error;
}

export async function editNote(id: string, { body, item, toResearch }: NoteDraft) {
  await change(id, { body, ...link(item), to_research: toResearch });
}

export async function markNote(id: string, marks: { to_research?: boolean; pinned?: boolean }) {
  await change(id, marks);
}

async function change(id: string, values: Record<string, unknown>) {
  const userId = await currentUser();
  // .single() turns "no row changed" into an error instead of a false success.
  const { error } = await getBrowserAuthClient().from("learner_notes")
    .update(values).eq("id", id).eq("user_id", userId).select("id").single();
  if (error) throw error;
}

export async function deleteNote(id: string) {
  const userId = await currentUser();
  const { error } = await getBrowserAuthClient().from("learner_notes")
    .delete().eq("id", id).eq("user_id", userId).select("id").single();
  if (error) throw error;
}

export async function notesAbout(item: NoteItem): Promise<{ id: string; body: string }[]> {
  const userId = await currentUser();
  const { data, error } = await getBrowserAuthClient().from("learner_notes").select("id,body")
    .eq("user_id", userId).eq("item_kind", item.kind).eq("item_id", item.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
