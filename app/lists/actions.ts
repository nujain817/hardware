"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { repo } from "@/lib/data/exports";
import { blankAccount, currentAccount } from "@/lib/accounts";
import { ACCOUNTS_MISSING } from "@/lib/data/repo";
import type { CartLine, SavedList } from "@/lib/types";

export type ListState = { ok?: string; error?: string };

const MAX_LISTS = 30;
const MAX_LINES = 100;

function cleanLines(raw: unknown): CartLine[] {
  const merged = new Map<string, number>();
  for (const l of Array.isArray(raw) ? raw : []) {
    const qty = Math.min(999, Math.floor(Number(l?.qty)));
    if (typeof l?.code === "string" && l.code.length < 60 && qty > 0) merged.set(l.code, Math.min(999, (merged.get(l.code) ?? 0) + qty));
  }
  return [...merged].slice(0, MAX_LINES).map(([code, qty]) => ({ code, qty }));
}

const cleanName = (v: FormDataEntryValue | null) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 40);

const friendly = (err: unknown) =>
  err instanceof Error && err.message === ACCOUNTS_MISSING ? "Saved lists aren't switched on yet. Please try again later." : "We couldn't save that just now. Please try again.";

/** Loads the account, applies a change to its lists and saves it. */
async function change(edit: (lists: SavedList[]) => string | null): Promise<ListState> {
  const { user, account } = await currentAccount();
  if (!user) return { error: "Please sign in to save lists." };
  const acc = account ?? blankAccount(user);
  const problem = edit(acc.lists);
  if (problem) return { error: problem };
  acc.updatedAt = new Date().toISOString();
  try {
    await repo.saveAccount(acc);
  } catch (err) {
    console.error("Save list:", err);
    return { error: friendly(err) };
  }
  revalidatePath("/account");
  return { ok: "saved" };
}

/** Saves the quote list under a name. The same name again updates that list. */
export async function saveList(prev: ListState, form: FormData): Promise<ListState> {
  const name = cleanName(form.get("name"));
  let lines: CartLine[] = [];
  try {
    lines = cleanLines(JSON.parse(String(form.get("lines") ?? "[]")));
  } catch {
    // Reported below.
  }
  if (!name) return { error: "Give the list a name, e.g. Master bath." };
  if (!lines.length) return { error: "Your quote list is empty." };
  const r = await change((lists) => {
    const now = new Date().toISOString();
    const same = lists.find((l) => l.name.toLowerCase() === name.toLowerCase());
    if (same) Object.assign(same, { lines, updatedAt: now });
    else if (lists.length >= MAX_LISTS) return `You can keep up to ${MAX_LISTS} lists. Delete one first.`;
    else lists.unshift({ id: randomUUID(), name, lines, updatedAt: now });
    return null;
  });
  return r.ok ? { ok: name } : r;
}

/** Adds one product to a saved list (or a new list with that name). */
export async function addToList(prev: ListState, form: FormData): Promise<ListState> {
  const code = String(form.get("code") ?? "").slice(0, 60);
  const qty = Math.max(1, Math.min(999, Math.floor(Number(form.get("qty") ?? 1)) || 1));
  const listId = String(form.get("list") ?? "");
  const newName = cleanName(form.get("newName"));
  if (!code) return { error: "Choose a product." };
  if (listId === "new" && !newName) return { error: "Name the new list, e.g. Kitchen." };
  let savedTo = "";
  const r = await change((lists) => {
    const now = new Date().toISOString();
    let list = listId === "new" ? lists.find((l) => l.name.toLowerCase() === newName.toLowerCase()) : lists.find((l) => l.id === listId);
    if (!list) {
      if (listId !== "new") return "That list no longer exists.";
      if (lists.length >= MAX_LISTS) return `You can keep up to ${MAX_LISTS} lists. Delete one first.`;
      list = { id: randomUUID(), name: newName, lines: [], updatedAt: now };
      lists.unshift(list);
    }
    list.lines = cleanLines([...list.lines, { code, qty }]);
    list.updatedAt = now;
    savedTo = list.name;
    return null;
  });
  return r.ok ? { ok: savedTo } : r;
}

export async function deleteList(form: FormData): Promise<void> {
  const id = String(form.get("id") ?? "");
  await change((lists) => {
    const i = lists.findIndex((l) => l.id === id);
    if (i >= 0) lists.splice(i, 1);
    return null;
  });
}
