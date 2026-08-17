import { createClient } from '@supabase/supabase-js';

let supabaseInstance = null;

export function getSupabase(env) {
  if (!supabaseInstance) {
    const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
    const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY;
    if (!url || !key) {
      throw new Error("Missing Supabase configuration in worker environment");
    }
    supabaseInstance = createClient(url, key);
  }
  return supabaseInstance;
}
