import { createClient } from "@supabase/supabase-js";
import { config } from "./config";

// Used for login and session only. All data goes through the LogeHub API.
export const supabase = createClient(config.supabaseUrl, config.supabasePublishableKey);
