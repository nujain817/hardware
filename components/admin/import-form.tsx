"use client";

import { useState } from "react";

type Summary = {
  total: number;
  added: { code: string; name: string }[];
  removed: { code: string; name: string }[];
  stockChanged: { code: string; name: string; from: number; to: number }[];
  priceChanged: { code: string; name: string; from: number; to: number }[];
  unchanged: number;
};

export function ImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function send(mode: "preview" | "apply") {
    if (!file) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    const r = await fetch(`/api/admin/import?mode=${mode}`, { method: "POST", body });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setError(j.error ?? "Upload failed.");
    setSummary(j);
    if (mode === "apply") setDone(true);
  }

  const List = ({ title, rows, render }: { title: string; rows: unknown[]; render: (r: never) => string }) =>
    rows.length ? (
      <details className="border-t border-line py-3">
        <summary className="cursor-pointer">{title} ({rows.length})</summary>
        <ul className="text-sm text-muted mt-2 max-h-64 overflow-auto">{rows.slice(0, 300).map((r, i) => <li key={i}>{render(r as never)}</li>)}</ul>
      </details>
    ) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3 items-center">
        <label className="sr-only" htmlFor="xlsx">Excel file</label>
        <input id="xlsx" type="file" accept=".xlsx" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setSummary(null); setDone(false); }} className="text-sm" />
        <button className="btn btn-outline" disabled={!file || busy} onClick={() => send("preview")}>{busy && !summary ? "Checking…" : "Preview changes"}</button>
      </div>
      {error && <p className="text-sale text-sm" role="alert">{error}</p>}
      {summary && (
        <div className="bg-sand border border-line p-6">
          <p className="mb-4">
            {done ? "Applied. " : ""}
            <b>{summary.total}</b> products in the file: <b>{summary.added.length}</b> new, <b>{summary.removed.length}</b> removed, <b>{summary.stockChanged.length}</b> stock changes, <b>{summary.priceChanged.length}</b> price changes, {summary.unchanged} unchanged.
          </p>
          <List title="New products" rows={summary.added} render={(r: { code: string; name: string }) => `${r.code} · ${r.name}`} />
          <List title="Removed (will be hidden)" rows={summary.removed} render={(r: { code: string; name: string }) => `${r.code} · ${r.name}`} />
          <List title="Stock changes" rows={summary.stockChanged} render={(r: { code: string; name: string; from: number; to: number }) => `${r.code} · ${r.name}: ${r.from} → ${r.to}`} />
          <List title="MRP changes" rows={summary.priceChanged} render={(r: { code: string; name: string; from: number; to: number }) => `${r.code} · ${r.name}: ₹${r.from} → ₹${r.to}`} />
          {!done && <button className="btn mt-5" disabled={busy} onClick={() => send("apply")}>{busy ? "Applying…" : "Apply to the store"}</button>}
        </div>
      )}
    </div>
  );
}
