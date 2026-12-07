"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Suggest = {
  total: number;
  fixed: string | null;
  categories: { label: string; href: string; count: number }[];
  products: { name: string; brand: string; code: string; href: string; price: string; inStock: boolean }[];
};

/** Search field with suggestions while typing. Works as a plain search form without JavaScript. */
export function SearchBox({
  id,
  className = "",
  inputClassName = "",
  placeholder = "Search products or codes",
  tabIndex,
  onNavigate,
  fullWidth = false,
}: {
  id: string;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  tabIndex?: number;
  onNavigate?: () => void;
  /** Suggestions as wide as the field (inside the mobile menu) instead of a wider panel. */
  fullWidth?: boolean;
}) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [data, setData] = useState<Suggest | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setData(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: Suggest | null) => {
          setData(d);
          setActive(-1);
        })
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const links = data ? [...data.categories.map((c) => c.href), ...data.products.map((p) => p.href)] : [];
  const go = (href: string) => {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  };
  const show = open && data && q.trim().length >= 2;

  return (
    <form
      ref={box}
      action="/search"
      role="search"
      className={`relative ${className}`}
      onSubmit={(e) => {
        if (active >= 0 && links[active]) {
          e.preventDefault();
          go(links[active]);
          return;
        }
        setOpen(false);
        onNavigate?.();
      }}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="text-muted shrink-0" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      <label htmlFor={id} className="sr-only">Search</label>
      <input
        id={id}
        name="q"
        value={q}
        tabIndex={tabIndex}
        autoComplete="off"
        placeholder={placeholder}
        role="combobox"
        aria-expanded={Boolean(show)}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!show || !links.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => (a + 1) % links.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => (a <= 0 ? links.length - 1 : a - 1));
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={inputClassName}
      />
      {show && (
        <div id={listId} role="listbox" aria-label="Suggestions" className={`absolute left-0 top-full mt-2 z-50 ${fullWidth ? "right-0" : "w-[min(92vw,420px)]"} bg-cream border border-line shadow-lg text-left normal-case tracking-normal max-h-[70vh] overflow-y-auto`}>
          {data.fixed && <p className="px-4 pt-3 text-xs text-muted">Showing results for <span className="text-ink">{data.fixed}</span></p>}
          {data.categories.map((c, i) => (
            <a
              key={c.href}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={active === i}
              href={c.href}
              onClick={(e) => {
                e.preventDefault();
                go(c.href);
              }}
              className={`flex justify-between gap-3 px-4 py-2.5 text-sm ${active === i ? "bg-sand" : "hover:bg-sand"}`}
            >
              <span>{c.label}</span>
              <span className="text-muted text-xs">{c.count}</span>
            </a>
          ))}
          {data.categories.length > 0 && data.products.length > 0 && <div className="border-t border-line" />}
          {data.products.map((p, j) => {
            const i = data.categories.length + j;
            return (
              <a
                key={p.href}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={active === i}
                href={p.href}
                onClick={(e) => {
                  e.preventDefault();
                  go(p.href);
                }}
                className={`block px-4 py-2.5 ${active === i ? "bg-sand" : "hover:bg-sand"}`}
              >
                <span className="block text-sm leading-snug">{p.name}</span>
                <span className="block text-xs text-muted mt-0.5">{p.brand} · {p.code} · {p.price}{p.inStock ? "" : " · Out of stock"}</span>
              </a>
            );
          })}
          {data.total === 0 ? (
            <p className="px-4 py-3 text-sm text-muted">No matches. Press Enter to search, or <a href={`/enquiry?q=${encodeURIComponent(q.trim())}`} className="underline">ask us to find it</a>.</p>
          ) : (
            <button type="submit" onMouseDown={() => setActive(-1)} className="block w-full text-left px-4 py-3 border-t border-line text-sm text-bronze hover:bg-sand">
              See all {data.total.toLocaleString("en-IN")} results
            </button>
          )}
        </div>
      )}
    </form>
  );
}
