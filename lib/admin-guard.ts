import "server-only";
import { notFound, redirect } from "next/navigation";
import { getUser, isAdmin, type User } from "./auth.ts";

/** Every admin page and action calls this first. */
export async function requireAdmin(next = "/admin"): Promise<User> {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!isAdmin(user)) notFound();
  return user;
}
