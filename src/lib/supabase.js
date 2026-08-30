import { createClient } from '@supabase/supabase-js'

// Credentials come from environment variables, never hard-coded.
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(url, anonKey)
