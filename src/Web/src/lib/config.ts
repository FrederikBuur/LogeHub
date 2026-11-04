// Public configuration from VITE_* variables. Never put secrets here.
function required(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name];
  if (!value) {
    throw new Error(`Missing configuration value ${name}. Copy .env.example to .env.local.`);
  }
  return value;
}

export const config = {
  supabaseUrl: required("VITE_SUPABASE_URL"),
  supabasePublishableKey: required("VITE_SUPABASE_PUBLISHABLE_KEY"),
  apiBaseUrl: required("VITE_API_BASE_URL"),
} as const;
