import { createClient } from "@supabase/supabase-js";

const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || "").trim();
const supabaseKey = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();
const validSupabaseUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(supabaseUrl);
export const supabaseConfigured = Boolean(
  validSupabaseUrl && supabaseKey && !/placeholder/i.test(supabaseKey)
);

// Static page generation is independent of a browser-side Supabase client.
// When optional client credentials are absent (for local previews or static
// builds), use a reserved invalid host so imports never throw and no request
// can be sent to an unintended service. Data loaders retain their fallbacks.
export const supabase = createClient(
  supabaseConfigured ? supabaseUrl : "https://supabase-not-configured.invalid",
  supabaseConfigured ? supabaseKey : "build-only-inert-key",
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }
);
