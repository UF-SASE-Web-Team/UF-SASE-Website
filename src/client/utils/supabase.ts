import { CLIENT_ENV } from "@client/env";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The /live quiz host talks to the SASE app's Supabase project directly. It is
// separate from the website's own login: officers sign in with their app account.

let client: SupabaseClient | null = null;

export const isLiveQuizConfigured = () => Boolean(CLIENT_ENV.VITE_SUPABASE_URL && CLIENT_ENV.VITE_SUPABASE_PUBLISHABLE_KEY);

/** Browser-only. The session lives in sessionStorage, so a shared projector laptop signs out when the tab closes. */
export function getSupabase(): SupabaseClient {
  if (typeof window === "undefined") throw new Error("The live quiz runs in the browser only.");
  const url = CLIENT_ENV.VITE_SUPABASE_URL;
  const key = CLIENT_ENV.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Live quiz isn't set up: add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");
  client ??= createClient(url, key, {
    auth: {
      storage: window.sessionStorage,
      storageKey: "sase-live-quiz-auth",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}
