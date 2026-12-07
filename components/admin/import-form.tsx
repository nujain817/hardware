"use client";

import { useState } from "react";

type Summary = {
  total: number;
  added: { code: string; name: string }[];
  removed: { code: string; name: string }[];
  stockChanged: { code: string; name: string; from: number; to: number }[];
  priceChanged: { code: string; name: string; from: number; to: number }[];
  unchanged: number;
  /** After applying: customers emailed that their product is back in stock. */
  notified?: number;
};

export function ImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [over, setOver] = useState(false);

  function pick(f: File | null | undefined) {
    if (f && !/\.xlsx$/i.test(f.name)) {
      setError("Please choose the Products Excel file (.xlsx).");
      return;
    }
    setFile(f ?? null);
    setSummary(null);
    setDone(false);
    setError("");
  }

  async function send(mode: "preview" | "apply") {
    if (!file) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    let r: Response, j: Record<string, unknown> & Partial<Summary>;
    try {
      r = await fetch(`/api/admin/import?mode=${mode}`, { method: "POST", body });
      j = await r.json();
    } catch {
      setBusy(false);
      return setError("Couldn't reach the store. Check your connection and try again.");
    }
    setBusy(false);
    if (!r.ok) return setError(String(j.error ?? "Upload failed."));
    setSummary(j as Summary);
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
      <label
        htmlFor="xlsx"
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files?.[0]); }}
        className={`flex flex-col sm:flex-row items-center gap-6 border-2 border-dashed px-8 py-10 cursor-pointer transition-colors focus-within:outline-2 focus-within:outline-bronze focus-within:outline-offset-2 ${over ? "border-bronze bg-sand" : file ? "border-ok/50 bg-white" : "border-[#cdbfa9] bg-white hover:border-bronze hover:bg-sand/60"}`}
      >
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke={file ? "#2f6b3f" : "#7a5c33"} strokeWidth="1.2" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
          <path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" />
          {file ? <path d="M9 14l2 2 4-4" /> : <path d="M12 17v-6M9.5 13.5L12 11l2.5 2.5" />}
        </svg>
        <span className="flex-1 text-center sm:text-left">
          {file ? (
            <>
              <span className="block font-medium text-ink">{file.name}</span>
              <span className="block text-sm text-muted mt-1">{(file.size / 1024).toFixed(0)} KB · ready to check. Click here to choose a different file.</span>
            </>
          ) : (
            <>
              <span className="block font-medium text-ink">Choose the Products Excel file</span>
              <span className="block text-sm text-muted mt-1">Click here, or drag the .xlsx file onto this box.</span>
            </>
          )}
        </span>
        <span className="btn btn-outline pointer-events-none shrink-0">{file ? "Change file" : "Choose file"}</span>
        <input id="xlsx" type="file" accept=".xlsx" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn" disabled={!file || busy} onClick={() => send("preview")}>{busy && !summary ? "Checking…" : "Preview changes"}</button>
        {!file && <span className="text-sm text-muted">Choose a file first, then preview what will change.</span>}
      </div>
      {error && <p className="text-sale text-sm" role="alert">{error}</p>}
      {summary && (
        <div className="bg-sand border border-line p-6">
          <p className="mb-4">
            {done ? "Applied. " : ""}
            <b>{summary.total}</b> products in the file: <b>{summary.added.length}</b> new, <b>{summary.removed.length}</b> removed, <b>{summary.stockChanged.length}</b> stock changes, <b>{summary.priceChanged.length}</b> price changes, {summary.unchanged} unchanged.{done && summary.notified ? ` ${summary.notified} customers were emailed that their product is back in stock.` : ""}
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
