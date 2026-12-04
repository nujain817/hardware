import "server-only";
import { jsonRepo } from "./json-repo.ts";
import { supabaseRepo } from "./supabase-repo.ts";
import type { Repo } from "./repo.ts";
import { SUPABASE_PUBLIC_KEY, SUPABASE_SECRET_KEY, SUPABASE_URL } from "../supabase-env.ts";

/** Live store when Supabase is configured, otherwise the preview store with sample data. */
export const isLive = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY && SUPABASE_PUBLIC_KEY);

export const repo: Repo = isLive ? supabaseRepo : jsonRepo;
