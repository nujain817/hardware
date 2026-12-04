import "server-only";
import { jsonRepo } from "./json-repo.ts";
import { supabaseRepo } from "./supabase-repo.ts";
import type { Repo } from "./repo.ts";

/** Live store when Supabase is configured, otherwise the preview store with sample data. */
export const isLive = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

export const repo: Repo = isLive ? supabaseRepo : jsonRepo;
