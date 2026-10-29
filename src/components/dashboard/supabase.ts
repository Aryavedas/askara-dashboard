import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = "https://tvnaqvznvnqdmkxrjtqj.supabase.co";
export const supabase = createClient(supabaseUrl, "sb_publishable_LX4vs5T_Wii4OUkW8uA1OQ_ky0jk8sU", {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
