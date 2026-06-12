const SUPABASE_URL = "https://qntxdkjaecdcuwnfvwmf.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFudHhka2phZWNkY3V3bmZ2d21mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyODU1MzYsImV4cCI6MjA5Njg2MTUzNn0.iVsuHtCcGtmHL9OA9POXC3mok2bkmuQIKLJBViYjTpE";

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);