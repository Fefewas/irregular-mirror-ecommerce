import { createClient } from "@supabase/supabase-js";
import env = require("../config/env");
import type { Database } from "./database.types";

const supabase = createClient<Database>(
  env.supabase.url,
  env.supabase.secretKey,
);

export = supabase;
