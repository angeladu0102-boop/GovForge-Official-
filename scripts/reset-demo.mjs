// Reset demo sandboxes on demand (Decision 012). The daily database job (migration 004b) does
// the same for sandboxes older than 24 hours; this script is for "clear it now".
//   node scripts/reset-demo.mjs          → delete demo sandboxes older than 24 hours
//   node scripts/reset-demo.mjs --all    → delete every demo sandbox now
// Never touches a real organization: the database function only deletes orgs marked is_demo.
// Temporarily needs SUPABASE_SERVICE_ROLE_KEY in .env.local (remove it afterwards, as in Decision 008).
import { createClient } from "@supabase/supabase-js";

process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const maxAge = process.argv.includes("--all") ? "0 seconds" : "24 hours";
const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data, error } = await admin.rpc("purge_demo_sandboxes", { max_age: maxAge });
if (error) {
  console.error("Reset failed:", error.message);
  process.exit(1);
}
console.log(`Deleted ${data} demo sandbox(es) older than ${maxAge}.`);
