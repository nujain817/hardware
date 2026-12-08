import { test } from "node:test";
import assert from "node:assert/strict";
import { priceFor } from "../lib/services/pricing.ts";
import { deliveryOptions } from "../lib/services/delivery.ts";
import { availableStock, isOpen } from "../lib/services/stock.ts";
import { diffCatalog, mergeCatalog, parseFinish, rowsToCatalog } from "../lib/services/import.ts";
import { buildOrder } from "../lib/services/orders.ts";
import type { DeliverySettings, Order, Product, Settings } from "../lib/types.ts";

const P = (over: Partial<Product> = {}): Product => ({
  code: "A1", name: "Tap", brand: "Kohler", menu: "Basin Faucets", category: "Lav Faucets", subCategory: "1H Lav",
  series: null, type: "Trim", finish: "Polished Chrome", finishCode: "CP", finishFamily: "Chrome", mrp: 10000,
  gstPercent: 18, tier: null, fragile: false, alsoNeeds: [], createdAt: "2/4/2026", group: "g", slug: "tap-a1", ...over,
});
const delivery: DeliverySettings = { localPins: ["400001"], categoryFees: { Sanitaryware: { local: 500, courier: 1500 } }, productFees: {}, defaultFee: { local: 300, courier: 800 }, freeAbove: 0, courierEnabled: true };
const settings: Settings = { discounts: [], delivery, categories: {}, menuOrder: [], hiddenCodes: [] };

test("product discount beats category and brand; otherwise lowest price", () => {
  const p = P();
  const rules = [
    { id: "1", scope: "brand" as const, target: "Kohler", kind: "percent" as const, value: 20, active: true },
    { id: "2", scope: "category" as const, target: "Lav Faucets", kind: "amount" as const, value: 500, active: true },
  ];
  assert.deepEqual(priceFor(p, rules), { mrp: 10000, price: 8000, percentOff: 20 });
  const own = [...rules, { id: "3", scope: "product" as const, target: "A1", kind: "percent" as const, value: 5, active: true }];
  assert.equal(priceFor(p, own).price, 9500);
  assert.equal(priceFor(p, rules.map((r) => ({ ...r, active: false }))).price, 10000);
});

test("delivery fees: product override, category, default, free threshold, local PINs", () => {
  const items = [{ product: P(), qty: 2 }, { product: P({ code: "W", category: "Sanitaryware" }), qty: 1 }];
  const o = deliveryOptions(items, "400001", 30000, delivery);
  assert.equal(o.find((x) => x.method === "local")!.fee, 300 * 2 + 500);
  assert.equal(o.find((x) => x.method === "courier")!.fee, 800 * 2 + 1500);
  assert.equal(deliveryOptions(items, "560001", 30000, delivery).find((x) => x.method === "local")!.available, false);
  assert.equal(deliveryOptions(items, "400001", 30000, { ...delivery, freeAbove: 25000 }).find((x) => x.method === "courier")!.fee, 0);
});

test("website stock = Excel stock minus orders not yet dispatched", () => {
  const now = Date.parse("2026-12-04T10:00:00Z");
  const o = (status: Order["status"], qty: number, createdAt = "2026-12-04T09:50:00Z") => ({ status, createdAt, lines: [{ code: "A1", qty }] }) as unknown as Order;
  const orders = [o("placed", 2), o("packed", 1), o("dispatched", 5), o("cancelled", 4), o("pending_payment", 1), o("pending_payment", 3, "2026-12-04T08:00:00Z")];
  assert.deepEqual(availableStock({ A1: 10, B: 1 }, orders, now), { A1: 6, B: 1 });
  assert.equal(isOpen(o("pending_payment", 1, "2026-12-04T08:00:00Z"), now), false);
});

test("finish names are cleaned and grouped", () => {
  assert.deepEqual(parseFinish("BRD- Bhrushed Rose Gold"), { code: "BRD", name: "Brushed Rose Gold", family: "Rose Gold" });
  assert.equal(parseFinish("CHROME").name, "Polished Chrome");
  assert.equal(parseFinish("PNTK- Polished Nickel & Teak Wood").family, "Mixed finish");
  assert.equal(parseFinish("NA- Not applicable").family, "Not applicable");
});

test("daily import: diff and merge hide removed products and keep them stored", () => {
  const row = (code: string, fresh: number, mrp = 100) => ({ "Product Code": code, Description: "Tap", Brand: "Delta", Color: "CP- Polished Chrome", Category: "Lav Faucets", "Sub Category": "x", Series: "", MRP: mrp, "GST %": 18, "Fresh Stock": fresh, "On Hold Qty": 1, "Damage Stock": 0, Fragile: false, "Must Order": "R1 or R2", Notes: "<p>Premium</p>", Type: "Trim", "Created At": "1/1/2026" });
  const cur = rowsToCatalog([row("A", 5), row("B", 3)]);
  const next = rowsToCatalog([row("A", 8, 120), row("C", 2)]);
  assert.deepEqual(next.products[0].alsoNeeds, ["R1", "R2"]);
  assert.equal(next.products[0].tier, "Premium");
  assert.equal(next.stock.A, 7);
  const d = diffCatalog({ ...cur, hiddenCodes: [] }, next);
  assert.deepEqual([d.added.map((p) => p.code), d.removed.map((p) => p.code), d.stockChanged.length, d.priceChanged.length], [["C"], ["B"], 1, 1]);
  const m = mergeCatalog({ products: cur.products, hiddenCodes: [] }, next);
  assert.deepEqual(m.products.map((p) => p.code).sort(), ["A", "B", "C"]);
  assert.deepEqual(m.hiddenCodes, ["B"]);
});

test("orders are priced on the server and checked against stock", () => {
  const p = P();
  const ctx = { email: "a@b.in", byCode: new Map([[p.code, p]]), visible: new Set([p.code]), stock: { A1: 2 }, settings, now: new Date("2026-12-04T10:00:00Z"), id: "abcd1234-0000" };
  const input = { lines: [{ code: "A1", qty: 2 }], customer: { name: "Asha", phone: "9876543210" }, address: { line1: "1 MG Road", city: "Mumbai", state: "Maharashtra", pin: "400001" }, delivery: "local" as const, payment: "cod" as const };
  const r = buildOrder(input, ctx);
  assert.ok("order" in r);
  assert.equal(r.order.total, 20000 + 600);
  assert.equal(r.order.status, "placed");
  const tooMany = buildOrder({ ...input, lines: [{ code: "A1", qty: 3 }] }, ctx);
  assert.ok("errors" in tooMany && tooMany.errors[0].includes("Only 2 left"));
  const badPin = buildOrder({ ...input, address: { ...input.address, pin: "560001" } }, ctx);
  assert.ok("errors" in badPin);
});

import { enquiryNumber, validateEnquiry } from "../lib/services/enquiry.ts";

test("enquiry validation", () => {
  const bad = validateEnquiry({ name: "A", phone: "123", lookingFor: "" });
  assert.equal(bad.ok, false);
  const good = validateEnquiry({ name: "Asha", phone: "98765 43210", lookingFor: "Brizo Litze shower in bronze", email: "" });
  assert.ok(good.ok);
  if (good.ok) assert.equal(good.value.phone, "9876543210");
  assert.equal(validateEnquiry({ name: "Asha", phone: "+919876543210", lookingFor: "Basin", email: "nope" }).ok, false);
  assert.match(enquiryNumber(new Date("2026-12-04T10:00:00Z"), "7f3a1234-0000"), /^EQ261204-7F3A$/);
});

test("product URLs are short, readable and unique", async () => {
  const { productSlug, withSlugs } = await import("../lib/services/catalog.ts");
  assert.equal(productSlug({ brand: "Delta", name: '3" Ceiling Mount Showerarm with Round Flange', code: "U4996" }), "delta-3-ceiling-mount-showerarm-with-round-flange-u4996");
  assert.equal(productSlug({ brand: "Kohler", name: "Kohler Rainduet", code: "K-1" }), "kohler-rainduet-k-1");
  assert.equal(productSlug({ brand: "General", name: "GL08", code: "GL08" }), "gl08");
  const long = productSlug({ brand: "Acquaviva", name: "Outdoor spa seating capacity 3 seat and 2 lounge total jet 73 total pumps 4 air regulator 2", code: "SSA-862" });
  assert.ok(long.length <= 80 && long.endsWith("-ssa-862") && !/-$/.test(long.replace("-ssa-862", "")), long);
  const { products, legacy } = withSlugs([P({ code: "A-1", name: "Tap", slug: "tap-a-1" }), P({ code: "a-1", name: "Tap", slug: "tap-a-1" })]);
  assert.deepEqual(products.map((p) => p.slug), ["kohler-tap-a-1", "kohler-tap-a-1-2"]);
  assert.equal(legacy.get("tap-a-1"), "kohler-tap-a-1");
});

test("WhatsApp message for a quote lists every piece and the customer", async () => {
  const { leadWhatsAppText } = await import("../lib/services/lead-message.ts");
  const text = leadWhatsAppText({
    id: "x", number: "QT261207-AB12", createdAt: "", status: "new", note: "", kind: "quote",
    name: "Asha", phone: "9818352027", email: "a@b.in", city: "Delhi", pin: "110001",
    lookingFor: "", brand: "", quantity: "2", details: "", source: "",
    items: [{ code: "K-1", name: "Basin mixer", brand: "Kohler", finish: "Chrome", qty: 2, mrp: 1000, price: 900, inStock: true }],
    estimate: 1800,
  });
  assert.match(text, /QT261207-AB12/);
  assert.match(text, /Kohler Basin mixer \(Chrome, K-1\) x 2/);
  assert.match(text, /₹1,800/);
  assert.match(text, /Mobile: 9818352027/);
});

test("passwords need 8+ characters, a letter and a number, and can't be common", async () => {
  const { passwordProblem } = await import("../lib/passwords.ts");
  assert.equal(passwordProblem("abc12"), "short");
  assert.equal(passwordProblem("abcdefgh"), "weak");
  assert.equal(passwordProblem("12345678"), "weak");
  assert.equal(passwordProblem("Password123"), "common");
  assert.equal(passwordProblem("asha2026x", "asha@example.in"), "common");
  assert.equal(passwordProblem("Teak-Basin-42"), null);
});

test("a trade discount covers every product, unless the shop's own offer is better", () => {
  const trade = { id: "trade", scope: "all" as const, target: "", kind: "percent" as const, value: 15, active: true };
  assert.equal(priceFor(P({ mrp: 10000 }), [trade]).price, 8500);
  const sale = { id: "s", scope: "product" as const, target: "A1", kind: "percent" as const, value: 20, active: true };
  assert.equal(priceFor(P({ mrp: 10000 }), [sale, trade]).price, 8000);
  assert.equal(priceFor(P({ mrp: 10000 }), []).price, 10000);
});
