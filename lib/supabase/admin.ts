import { createClient } from "@supabase/supabase-js";

// Server-only client with the service role key. Used for writes so users
// can't edit their own conversations or reopen a closed day from the browser.
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
