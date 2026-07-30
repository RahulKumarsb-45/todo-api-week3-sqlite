const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing SUPABASE_URL or SUPABASE_KEY. Copy .env.example to .env and fill in your Supabase project values."
  );
}

// anon key only — never use the service_role key here, it bypasses all security.
const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;
