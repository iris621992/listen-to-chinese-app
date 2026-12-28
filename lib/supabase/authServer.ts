import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { contentKeyHeaders } from "./contentAccess";
import { resolveSupabasePublicConfig } from "./publicConfig";

/** `content` is for reading lessons or questions with the learner's session. Everything personal is read without it. */
export async function createServerAuthClient({ content = false }: { content?: boolean } = {}) {
  const config = resolveSupabasePublicConfig({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  const cookieStore = await cookies();

  return createServerClient(config.url, config.key, {
    global: { headers: content ? contentKeyHeaders() : {} },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot write cookies.
          // The request Proxy refreshes and persists the session instead.
        }
      },
    },
  });
}
