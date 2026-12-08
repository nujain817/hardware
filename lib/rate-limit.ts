import "server-only";
import { headers } from "next/headers";

const hits = new Map<string, number[]>();

/**
 * True when this visitor has sent too many forms recently. A simple guard against bots
 * flooding the enquiry and notify forms. Kept in memory, so each server counts on its own.
 */
export async function tooMany(bucket: string, limit = 5, windowMs = 10 * 60 * 1000): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-nf-client-connection-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > windowMs) hits.delete(k);
  return recent.length > limit;
}

const failures = new Map<string, number[]>();
const LOCK_AFTER = 5;
const LOCK_MS = 15 * 60 * 1000;

/** True while an email is locked after too many wrong passwords (5 in 15 minutes). */
export function isLockedOut(email: string): boolean {
  const now = Date.now();
  const recent = (failures.get(email) ?? []).filter((t) => now - t < LOCK_MS);
  failures.set(email, recent);
  return recent.length >= LOCK_AFTER;
}

export function recordFailedSignIn(email: string): void {
  const now = Date.now();
  failures.set(email, [...(failures.get(email) ?? []).filter((t) => now - t < LOCK_MS), now]);
  if (failures.size > 5000) for (const [k, v] of failures) if (now - v[v.length - 1] > LOCK_MS) failures.delete(k);
}

export function clearFailedSignIns(email: string): void {
  failures.delete(email);
}
