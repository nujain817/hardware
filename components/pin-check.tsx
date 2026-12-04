"use client";

import { useState } from "react";

type Opt = { method: string; label: string; fee: number; available: boolean; note?: string };
const inr = (n: number) => (n === 0 ? "Free" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n));

export function PinCheck({ code }: { code: string }) {
  const [pin, setPin] = useState("");
  const [opts, setOpts] = useState<Opt[] | null>(null);
  const [err, setErr] = useState("");
  async function check(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const r = await fetch(`/api/delivery?pin=${encodeURIComponent(pin)}&code=${encodeURIComponent(code)}`);
    const j = await r.json();
    if (!r.ok) { setOpts(null); setErr(j.error ?? "Couldn't check that PIN code."); return; }
    setOpts(j.options);
  }
  return (
    <div className="border-t border-line pt-5">
      <form onSubmit={check} className="flex gap-2">
        <label htmlFor="pin" className="sr-only">PIN code</label>
        <input id="pin" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="Delivery PIN code" className="field max-w-[200px]" />
        <button className="btn btn-outline">Check</button>
      </form>
      {err && <p className="text-sm text-sale mt-2">{err}</p>}
      {opts && (
        <ul className="mt-3 text-sm space-y-1">
          {opts.map((o) => (
            <li key={o.method} className={o.available ? "" : "text-muted"}>
              {o.label}: {o.available ? inr(o.fee) : o.note}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
