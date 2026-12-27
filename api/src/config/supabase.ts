import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";
import env = require("./env");

const supabase = createClient<Database>(
  env.supabase.url,
  env.supabase.secretKey,
);

export = supabase;
