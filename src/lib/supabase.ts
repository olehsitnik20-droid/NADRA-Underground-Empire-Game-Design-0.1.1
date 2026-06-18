import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export function getSupabase(telegramId: number) {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        "x-telegram-id": String(telegramId),
      },
    },
  });
}

// Legacy singleton for backward compatibility during migration
import { createClient as createClientLegacy } from "@supabase/supabase-js";
export const supabase = createClientLegacy(supabaseUrl, supabaseAnonKey);
