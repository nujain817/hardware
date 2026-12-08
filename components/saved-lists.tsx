"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addToList, saveList, type ListState } from "@/app/lists/actions";
import { useCart } from "./cart-context";
import type { CartLine } from "@/lib/types";

export type ListSummary = { id: string; name: string; count: number };

/** Product page: save this piece into a named project list ("Master bath", "Kitchen"). */
export function SaveToList({ code, lists, signedIn }: { code: string; lists: ListSummary[]; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(lists[0]?.id ?? "new");
  const [state, action, busy] = useActionState<ListState, FormData>(addToList, {});
  // After saving into a new list, select that list for the next save.
  useEffect(() => {
    const saved = lists.find((l) => l.name === state.ok);
    if (saved) setChoice(saved.id);
  }, [state.ok, lists]);
  if (!signedIn)
    return <p className="text-sm text-muted"><Link href="/login" className="underline">Sign in</Link> to save pieces into a list for each project.</p>;
  if (!open)
    return (
      <div className="text-sm flex flex-wrap items-center gap-3">
        <button type="button" className="underline" onClick={() => setOpen(true)}>Save to a project list</button>
        {state.ok && <span role="status" className="text-ok">Saved to {state.ok}.</span>}
      </div>
    );
  return (
    <form action={action} className="border border-line bg-white p-4 flex flex-col gap-3 text-sm">
      <input type="hidden" name="code" value={code} />
      <label>Save to
        <select name="list" value={choice} onChange={(e) => setChoice(e.target.value)} className="field mt-1 !min-h-10 !py-1.5">
          {lists.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.count})</option>)}
          <option value="new">New list…</option>
        </select>
      </label>
      {choice === "new" && <label>List name<input name="newName" required maxLength={40} placeholder="e.g. Master bath" className="field mt-1 !min-h-10 !py-1.5" /></label>}
      {state.error && <p role="alert" className="text-sale">{state.error}</p>}
      {state.ok && <p role="status" className="text-ok">Saved to {state.ok}. <Link href="/account#lists" className="underline">See your lists</Link></p>}
      <div className="flex gap-3">
        <button className="btn !min-h-10" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <button type="button" className="btn btn-outline !min-h-10" onClick={() => setOpen(false)}>Close</button>
      </div>
    </form>
  );
}

/** Quote list page: keep the whole list under a project name. */
export function SaveListForm({ names }: { names: string[] }) {
  const { lines } = useCart();
  const [state, action, busy] = useActionState<ListState, FormData>(saveList, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-3 text-sm mt-6">
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />
      <label className="flex-1 min-w-[200px]">Save this list for later
        <input name="name" required maxLength={40} list="list-names" placeholder="Project name, e.g. Master bath" className="field mt-1" />
        <datalist id="list-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
      </label>
      <button className="btn btn-outline" disabled={busy || !lines.length}>{busy ? "Saving…" : "Save list"}</button>
      {state.error && <p role="alert" className="w-full text-sale">{state.error}</p>}
      {state.ok && <p role="status" className="w-full text-ok">Saved as &ldquo;{state.ok}&rdquo;. Find it under <Link href="/account#lists" className="underline">Your account</Link>.</p>}
    </form>
  );
}

/** Account page: put a saved list into the quote list and go and send it. */
export function SendListButton({ lines }: { lines: CartLine[] }) {
  const { replace } = useCart();
  const router = useRouter();
  return (
    <button type="button" className="btn !min-h-10" onClick={() => { replace(lines); router.push("/cart"); }}>
      Send for a quote
    </button>
  );
}
