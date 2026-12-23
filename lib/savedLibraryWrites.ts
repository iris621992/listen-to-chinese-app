import { getBrowserAuthClient } from "@/lib/supabase/authBrowser";
import { SAVED_STORAGE, type SavedItem, type SavedKind } from "@/lib/savedLibrary";

type Target = Pick<SavedItem, "kind" | "id">;

// Keeps each request address well under the server's length limit.
const BATCH = 50;

export async function currentUser() {
  const { data, error } = await getBrowserAuthClient().auth.getUser();
  if (error || !data.user) throw new Error("session");
  return data.user.id;
}

async function eachBatch(items: Target[], run: (kind: SavedKind, ids: string[]) => Promise<void>) {
  for (const kind of ["vocabulary", "character"] as const) {
    const ids = items.filter((item) => item.kind === kind).map((item) => item.id);
    for (let start = 0; start < ids.length; start += BATCH) await run(kind, ids.slice(start, start + BATCH));
  }
}

export async function addToCollection(items: Target[], collectionId: string) {
  const userId = await currentUser();
  await eachBatch(items, async (kind, ids) => {
    const { members, key } = SAVED_STORAGE[kind];
    const { error } = await getBrowserAuthClient().from(members).upsert(
      ids.map((id) => ({ user_id: userId, folder_id: collectionId, [key]: id })),
      { onConflict: `user_id,folder_id,${key}`, ignoreDuplicates: true },
    );
    if (error) throw error;
  });
}

export async function removeFromCollection(items: Target[], collectionId: string) {
  const userId = await currentUser();
  await eachBatch(items, async (kind, ids) => {
    const { members, key } = SAVED_STORAGE[kind];
    const { error } = await getBrowserAuthClient().from(members).delete()
      .eq("user_id", userId).eq("folder_id", collectionId).in(key, ids);
    if (error) throw error;
  });
}

/** Removing a save also takes the item out of every collection. */
export async function unsaveItems(items: Target[]) {
  const userId = await currentUser();
  await eachBatch(items, async (kind, ids) => {
    const { saved, key } = SAVED_STORAGE[kind];
    const { error } = await getBrowserAuthClient().from(saved).delete().eq("user_id", userId).in(key, ids);
    if (error) throw error;
  });
}

export async function createCollection(name: string): Promise<{ id: string; name: string }> {
  const userId = await currentUser();
  const { data, error } = await getBrowserAuthClient().from("saved_library_folders")
    .insert({ user_id: userId, folder_name: name }).select("id,folder_name").single();
  if (error || !data) throw error ?? new Error("create");
  return { id: data.id, name: data.folder_name };
}

export async function renameCollection(id: string, name: string) {
  const userId = await currentUser();
  const { error } = await getBrowserAuthClient().from("saved_library_folders")
    .update({ folder_name: name }).eq("id", id).eq("user_id", userId).select("id").single();
  if (error) throw error;
}

/** The items stay saved; only the grouping goes away. */
export async function deleteCollection(id: string) {
  const userId = await currentUser();
  const { error } = await getBrowserAuthClient().from("saved_library_folders")
    .delete().eq("id", id).eq("user_id", userId).select("id").single();
  if (error) throw error;
}
