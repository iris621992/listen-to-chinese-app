import { redirect } from "next/navigation";
import { accountHref, type AccountLocale } from "@/lib/auth/accountLocale";
import { requireLearner } from "@/lib/auth/learnerIdentity";
import { parseSavedItems, type SavedLibrary } from "@/lib/savedLibrary";
import { createServerAuthClient } from "@/lib/supabase/authServer";

/** Signed-in learner, their profile and everything they saved. Row security limits every read to them. */
export async function loadAccountPage(locale: AccountLocale) {
  let identity: Awaited<ReturnType<typeof requireLearner>>;
  try { identity = await requireLearner(); } catch { redirect(accountHref("/login", locale)); }

  const client = await createServerAuthClient();
  const [profile, folders, saved] = await Promise.all([
    client.from("profiles").select("display_name,avatar_url").eq("user_id", identity.userId).maybeSingle(),
    client.from("saved_library_folders").select("id,folder_name").eq("user_id", identity.userId)
      .order("created_at", { ascending: true }),
    client.rpc("saved_library_list_v1", { p_locale: locale }),
  ]);
  const items = saved.error ? null : parseSavedItems(saved.data);
  const library: SavedLibrary | null = !items || folders.error ? null : {
    items,
    collections: (folders.data ?? []).map((folder) => ({ id: folder.id as string, name: folder.folder_name as string })),
  };
  const displayName = typeof profile.data?.display_name === "string" ? profile.data.display_name.trim() : "";
  const avatarPath = typeof profile.data?.avatar_url === "string"
    && profile.data.avatar_url.startsWith(identity.userId + "/") ? profile.data.avatar_url : null;
  return { identity, library, displayName, avatarPath };
}
