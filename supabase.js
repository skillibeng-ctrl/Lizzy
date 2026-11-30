import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = "https://wrnwxaxseqnverwiwagj.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indybnd4YXhzZXFudmVyd2l3YWdqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg0MTg0ODYsImV4cCI6MjA3Mzk5NDQ4Nn0.u_P9bDetvxZlgA3R6c3JIxhXMzlNIWDzIgD4yS5O-Ro";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
