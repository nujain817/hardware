import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { Product } from "./types.ts";
import { ArtSvg } from "@/components/product-art";
import { STORE } from "./store-config.ts";

/** Sharing-preview images (WhatsApp, Instagram, Facebook, Google): 1200 × 630. */
export const OG_SIZE = { width: 1200, height: 630 };

const FONT_DIR = path.join(process.cwd(), "lib/og-fonts");
let fonts: Promise<{ name: string; data: Buffer; weight: 500; style: "normal" }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all([
    readFile(path.join(FONT_DIR, "cormorant-garamond-latin-500-normal.woff")).then((data) => ({ name: "Display", data, weight: 500 as const, style: "normal" as const })),
    readFile(path.join(FONT_DIR, "manrope-latin-500-normal.woff")).then((data) => ({ name: "Body", data, weight: 500 as const, style: "normal" as const })),
    // The "-ext" sets carry the rupee sign (₹).
    readFile(path.join(FONT_DIR, "cormorant-garamond-latin-ext-500-normal.woff")).then((data) => ({ name: "DisplayExt", data, weight: 500 as const, style: "normal" as const })),
    readFile(path.join(FONT_DIR, "manrope-latin-ext-500-normal.woff")).then((data) => ({ name: "BodyExt", data, weight: 500 as const, style: "normal" as const })),
  ]);
  return fonts;
}

const CACHE = {
  // Browsers and WhatsApp: a day. Netlify's CDN: a day, then refresh in the background.
  "Cache-Control": "public, max-age=86400",
  "Netlify-CDN-Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
};

const C = { cream: "#f3efe7", ink: "#20211f", bronze: "#76603b", gold: "#c4a779", stone: "#20211f", muted: "#cfc9bf" };

export async function storeCard() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: `radial-gradient(ellipse at 50% 35%, #3a3a36, ${C.stone} 75%)`, color: C.cream }}>
        <div style={{ fontFamily: "Body, BodyExt", fontSize: 22, letterSpacing: 8, textTransform: "uppercase", color: C.gold, display: "flex" }}>Kohler · Brizo · Delta · Duravit</div>
        <div style={{ width: 640, height: 2, background: C.gold, marginTop: 44 }} />
        <div style={{ fontFamily: "Display, DisplayExt", fontSize: 108, letterSpacing: 44, paddingLeft: 44, textTransform: "uppercase", marginTop: 22, display: "flex" }}>{STORE.name}</div>
        <div style={{ width: 640, height: 2, background: C.gold, marginTop: 18 }} />
        <div style={{ fontFamily: "Body, BodyExt", fontSize: 24, letterSpacing: 12, paddingLeft: 12, textTransform: "uppercase", marginTop: 34, color: C.gold, display: "flex" }}>{STORE.tagline}</div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts(), headers: CACHE },
  );
}

export async function productCard(p: Product, opts: { title: string; price: string; mrp?: string; percentOff: number }) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.cream, color: C.ink }}>
        <div style={{ width: 560, height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: `radial-gradient(ellipse at 50% 35%, #3a3a36, ${C.stone} 75%)` }}>
          <ArtSvg product={p} tone="dark" style={{ width: 400, height: 400 }} />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px" }}>
          <div style={{ fontFamily: "Body, BodyExt", fontSize: 22, letterSpacing: 6, textTransform: "uppercase", color: C.bronze, display: "flex" }}>{p.brand === "General" ? STORE.name : p.brand}</div>
          <div style={{ fontFamily: "Display, DisplayExt", fontSize: opts.title.length > 60 ? 46 : 58, lineHeight: 1.08, marginTop: 22, display: "flex" }}>{opts.title.length > 110 ? `${opts.title.slice(0, 108)}…` : opts.title}</div>
          {p.finishFamily !== "Not applicable" && !opts.title.toLowerCase().includes(p.finish.toLowerCase()) && <div style={{ fontFamily: "Body, BodyExt", fontSize: 24, color: "#6f665c", marginTop: 20, display: "flex" }}>{p.finish}</div>}
          <div style={{ display: "flex", alignItems: "baseline", marginTop: 34 }}>
            <div style={{ fontFamily: "Display, DisplayExt", fontSize: 60, display: "flex" }}>{opts.price}</div>
            {opts.mrp && <div style={{ fontFamily: "Body, BodyExt", fontSize: 26, color: "#8a8276", marginLeft: 18, textDecoration: "line-through", display: "flex" }}>{opts.mrp}</div>}
            {opts.percentOff > 0 && <div style={{ fontFamily: "Body, BodyExt", fontSize: 20, background: "#9a3b1e", color: C.cream, padding: "6px 12px", marginLeft: 18, display: "flex" }}>{`${opts.percentOff}% OFF`}</div>}
          </div>
          <div style={{ fontFamily: "Body, BodyExt", fontSize: 20, color: "#8a8276", marginTop: 12, display: "flex" }}>{`MRP incl. GST · Code ${p.code}`}</div>
          <div style={{ fontFamily: "Display, DisplayExt", fontSize: 30, letterSpacing: 10, textTransform: "uppercase", marginTop: 46, display: "flex" }}>{STORE.name}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts(), headers: CACHE },
  );
}
