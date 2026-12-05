// Supabase public client configuration for Jukeboxen by SK.
// Publishable keys are intended for browser use; never put a secret key here.
const SUPABASE_URL = "https://ffirxjtcnwcebbormnf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_INawwW3QQWf51ez9cs66Cg_8bUqFmo-";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
