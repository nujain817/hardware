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
