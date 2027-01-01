import { revalidatePath, unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { VERSION_MS } from "@/lib/supabase/contentAccess";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Clears the kept pages (lib/sharedPages.ts) after a publication. Admin calls it each time it publishes.
 * It needs no password: the database says whether anything new was published, and each version clears the pages once.
 */
export async function POST() {
  const { data: version, error } = await createServerSupabaseClient().rpc("published_content_version_v1");
  if (error || typeof version !== "string") return NextResponse.json({ refreshed: false }, { status: 503 });

  let isNew = false;
  await unstable_cache(async () => { isNew = true; return true; },
    ["kept-pages-cleared", version, process.env.VERCEL_DEPLOYMENT_ID ?? ""], { revalidate: false })();
  if (isNew) {
    // A server may still hold the version before this one for a moment, and would make the pages from it.
    await new Promise((resolve) => setTimeout(resolve, VERSION_MS));
    revalidatePath("/shared/[context]", "layout");
  }
  return NextResponse.json({ refreshed: isNew });
}
