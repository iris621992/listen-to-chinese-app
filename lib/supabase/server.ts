import { createClient } from "@supabase/supabase-js";
import { contentKeyHeaders, createSharedFetch } from "./contentAccess";
import { resolveSupabasePublicConfig } from "./publicConfig";
import { noteFailedRead } from "./readFailures";

// Resolve the public config when a client is created, not when the module loads,
// so importing this module never fails during build-time page configuration.
const readConfig = () => resolveSupabasePublicConfig({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

let sharedFetch: typeof fetch | null = null;

/** Notes a read that got no answer. "Not found" is an answer. */
const noted = (read: typeof fetch): typeof fetch => async (input, init) => {
  try {
    const response = await read(input, init);
    if (!response.ok && response.status !== 404) noteFailedRead();
    return response;
  } catch (error) {
    noteFailedRead();
    throw error;
  }
};

/**
 * Reads as a visitor, never as the signed-in learner. `shared` keeps published lessons for all readers until the next
 * publication; leave it out for anything a learner typed, such as a search.
 */
export const createServerSupabaseClient = ({ shared = false }: { shared?: boolean } = {}) => {
  const config = readConfig();
  if (shared) sharedFetch ??= noted(createSharedFetch(config.key));
  return createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { headers: contentKeyHeaders(), ...(shared && sharedFetch ? { fetch: sharedFetch } : {}) },
  });
};
