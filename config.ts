export const CONFIG = {
  // Gemini AI Configuration
  GEMINI: {
    API_KEY:
      process.env.EXPO_PUBLIC_GEMINI_API_KEY || "your_gemini_api_key_here",
    MODEL: process.env.EXPO_PUBLIC_GEMINI_MODEL || "gemini-2.0-flash",
    MAX_TOKENS: parseInt(process.env.EXPO_PUBLIC_GEMINI_MAX_TOKENS || "100"),
    TEMPERATURE: parseFloat(
      process.env.EXPO_PUBLIC_GEMINI_TEMPERATURE || "0.7"
    ),
  },
  // Supabase Configuration
  SUPABASE: {
    URL: process.env.EXPO_PUBLIC_SUPABASE_URL || "your_supabase_url_here",
    ANON_KEY:
      process.env.EXPO_PUBLIC_SUPABASE_KEY || "your_supabase_anon_key_here",
  },
  // UI Configuration
  UI: {
    GRADIENT_COLORS: ["#667eea", "#764ba2"],
    ANIMATION_DURATION: 300,
  },
  // Storage Keys
  STORAGE_KEYS: {
    TASKS_PREFIX: "tasks_",
    SUMMARY_PREFIX: "summary_",
    DEVICE_USER_ID: "device_user_id",
    HAS_SEEN_HOW_IT_WORKS: "has_seen_how_it_works",
  },
};

export default CONFIG;
