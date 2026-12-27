
const { createClient } = require("@supabase/supabase-js");

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Supabase maxfiy sozlamalari topilmadi!");
}

console.log("SUPABASE URL:", Boolean(supabaseUrl));
console.log(
  "SECRET KEY:",
  supabaseKey.startsWith("sb_secret_")
);

const supabase = createClient(
  supabaseUrl,
  supabaseKey
);

module.exports = supabase;