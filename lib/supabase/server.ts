import { createClient } from "@supabase/supabase-js";
import { resolveSupabasePublicConfig } from "./publicConfig";

// Resolve the public config when a client is created, not when the module loads,
// so importing this module never fails during build-time page configuration.
const readConfig = () => resolveSupabasePublicConfig({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});

export const createServerSupabaseClient = () => {
  const config = readConfig();
  return createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
};
