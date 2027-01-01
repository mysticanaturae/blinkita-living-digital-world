const environment = import.meta.env || {};
const supabaseUrl = (environment.VITE_SUPABASE_URL || "").trim().replace(/\/$/, "");
const supabaseAnonKey = (environment.VITE_SUPABASE_ANON_KEY || "").trim();

export const supabaseConfig = Object.freeze({
  url: supabaseUrl,
  anonKey: supabaseAnonKey,
  isConfigured: Boolean(supabaseUrl && supabaseAnonKey)
});

export function getSupabaseConfigurationStatus() {
  if (!supabaseConfig.isConfigured) {
    return {
      configured: false,
      message: "Cloud accounts and synchronisation are not connected yet."
    };
  }

  try {
    const parsed = new URL(supabaseConfig.url);
    if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".supabase.co")) {
      return {
        configured: false,
        message: "The Supabase project URL is invalid. Use the HTTPS Project URL from Supabase settings."
      };
    }
  } catch {
    return {
      configured: false,
      message: "The Supabase project URL is invalid."
    };
  }

  return { configured: true, message: "Supabase project settings are present." };
}
