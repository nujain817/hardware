import { test } from "node:test";
import assert from "node:assert/strict";
import { canCustomerCancel, cleanRefund, cleanTracking, refundDue, statusChange } from "../lib/services/order-updates.ts";
import { matchesPrepared, normalizeWords, prepareQuery, editDistance } from "../lib/services/search.ts";
import { alertsToSend, waitingCounts } from "../lib/services/stock-alerts.ts";
import type { Enquiry, Order, Product } from "../lib/types.ts";

const P = (over: Partial<Product> = {}): Product => ({
  code: "A1", name: "Tap", brand: "Kohler", menu: "Basin Faucets", category: "Lav Faucets", subCategory: "1H Lav",
  series: null, type: "Trim", finish: "Polished Chrome", finishCode: "CP", finishFamily: "Chrome", mrp: 10000,
  gstPercent: 18, tier: null, fragile: false, alsoNeeds: [], createdAt: "2/4/2026", group: "g", slug: "tap-a1", ...over,
});

const O = (over: Partial<Order> = {}): Order => ({
  id: "o1", number: "FF261207-AAAA", createdAt: "2026-12-07T05:00:00.000Z", status: "placed", payment: "cod", paid: false,
  customer: { email: "a@b.in", name: "Asha", phone: "9800000000" }, address: { line1: "1 Road", city: "Pune", state: "Maharashtra", pin: "411001" },
  delivery: "courier", lines: [{ code: "A1", name: "Tap", finish: "Chrome", qty: 1, mrp: 1000, unitPrice: 1000, deliveryFee: 0 }],
  subtotal: 1000, deliveryTotal: 0, total: 1000, ...over,
});
const now = new Date("2026-12-07T10:00:00.000Z");

test("customer can cancel only before dispatch", () => {
  assert.equal(canCustomerCancel(O({ status: "placed" })), true);
  assert.equal(canCustomerCancel(O({ status: "packed" })), true);
  assert.equal(canCustomerCancel(O({ status: "dispatched" })), false);
  const late = statusChange(O({ status: "dispatched" }), "cancelled", { by: "customer", now });
  assert.ok("error" in late);
  const notCancel = statusChange(O(), "delivered", { by: "customer", now });
  assert.ok("error" in notCancel);
});

test("status change records history, cancellation and COD payment", () => {
  const c = statusChange(O(), "cancelled", { by: "customer", now, reason: "Ordered by mistake" });
  assert.ok(!("error" in c));
  assert.equal(c.changed, true);
  assert.equal(c.patch.status, "cancelled");
  assert.deepEqual(c.patch.history?.map((h) => h.status), ["placed", "cancelled"]);
  assert.deepEqual(c.patch.cancellation, { by: "customer", reason: "Ordered by mistake", at: now.toISOString() });
  const d = statusChange(O({ status: "dispatched" }), "delivered", { by: "store", now });
  assert.ok(!("error" in d) && d.patch.paid === true);
  const same = statusChange(O(), "placed", { by: "store", now, tracking: { courier: "Delhivery", number: "123" } });
  assert.ok(!("error" in same) && !same.changed && same.patch.status === undefined && same.patch.tracking?.number === "123");
});

test("tracking needs courier and number; link must be https", () => {
  assert.equal(cleanTracking({}), undefined);
  assert.ok("error" in (cleanTracking({ courier: "Delhivery" }) as object));
  assert.ok("error" in (cleanTracking({ courier: "D", number: "1", url: "javascript:alert(1)" }) as object));
  assert.deepEqual(cleanTracking({ courier: " Delhivery ", number: "AWB1", url: "https://t.example/AWB1" }), { courier: "Delhivery", number: "AWB1", url: "https://t.example/AWB1" });
});

test("refund due only for paid online orders that were cancelled", () => {
  assert.equal(refundDue(O({ status: "cancelled" })), 0);
  assert.equal(refundDue(O({ status: "cancelled", payment: "online", paid: true })), 1000);
  assert.equal(refundDue(O({ status: "cancelled", payment: "online", paid: true, refund: { amount: 1000, method: "UPI", reference: "", at: "" } })), 0);
  assert.ok("error" in cleanRefund({ amount: "2000", method: "UPI" }, now, 1000));
  assert.ok("error" in cleanRefund({ amount: "500" }, now, 1000));
  assert.deepEqual(cleanRefund({ amount: "500", method: "UPI", reference: "R1" }, now, 1000), { refund: { amount: 500, method: "UPI", reference: "R1", at: now.toISOString() } });
});

test("search understands Indian words, short forms, plurals and typos", () => {
  const wc = P({ code: "WC1", name: "Toilet WM 54cm Starck 3 white", subCategory: "Wall Mounted WC Rimless", menu: "Sanitaryware" });
  const hf = P({ code: "HF1", name: "Health Faucet Kit", subCategory: "Health Faucet", menu: "Fittings & Drains" });
  const tap = P({ code: "LAV1", name: "Single Handle Lavatory Faucet", subCategory: "1H Lav" });
  const holder = P({ code: "TP1", name: "Toilet Paper Holder", subCategory: "Toilet Paper Holder" });
  const spare = P({ code: "SP1", name: "Cartridge", subCategory: "Spares" });
  const spa = P({ code: "SPA1", name: "Whirlpool Bath", subCategory: "Spa/Jaccuzi" });
  const all = [wc, hf, tap, holder, spare, spa];
  const find = (q: string) => all.filter((p) => matchesPrepared(p, prepareQuery(q, all))).map((p) => p.code);
  assert.deepEqual(find("commode"), ["WC1"]);
  assert.deepEqual(find("wall hung commode"), ["WC1"]);
  assert.deepEqual(find("jet spray"), ["HF1"]);
  assert.deepEqual(find("basin taps"), ["LAV1"]);
  assert.deepEqual(find("tiolet"), ["WC1"]);
  assert.deepEqual(find("jacuzzi"), ["SPA1"]);
  assert.deepEqual(find("lav1"), ["LAV1"]);
  assert.equal(prepareQuery("tiolet", all).correctedText, "toilet");
  assert.deepEqual(normalizeWords("Single-Handle Wall-Mount T&S"), ["singlehandle", "wallmount", "bathtub", "shower"]);
  assert.equal(editDistance("tiolet", "toilet", 2), 1);
});

test("back-in-stock emails go to waiting requests once the product has stock", () => {
  const E = (over: Partial<Enquiry>): Enquiry => ({ id: "e", number: "EQ", createdAt: "", status: "new", name: "A", phone: "9800000000", email: "a@b.in", city: "", lookingFor: "", brand: "", quantity: "", details: "", source: "", note: "", ...over });
  const list = [
    E({ id: "1", kind: "notify", code: "A1" }),
    E({ id: "2", kind: "notify", code: "B1" }),
    E({ id: "3", kind: "notify", code: "A1", notifiedAt: "x" }),
    E({ id: "4", code: "A1" }),
  ];
  assert.deepEqual(alertsToSend(list, { A1: 2, B1: 0 }).map((e) => e.id), ["1"]);
  assert.deepEqual([...waitingCounts(list)], [["A1", 1], ["B1", 1]]);
});

test("quote request: server prices, any quantity, needs name and mobile", async () => {
  const { buildQuoteRequest } = await import("../lib/services/quote.ts");
  const a = P({ code: "A1", mrp: 10000 });
  const b = P({ code: "B1", name: "Basin", mrp: 5000 });
  const ctx = { byCode: new Map([["A1", a], ["B1", b]]), visible: new Set(["A1", "B1"]), stock: { A1: 2, B1: 0 }, priceOf: (p: Product) => p.mrp * 0.9, displayName: (n: string) => n };
  const ok = buildQuoteRequest({ name: "Asha", phone: "98000 00000", lines: [{ code: "A1", qty: 5 }, { code: "B1", qty: 1 }, { code: "A1", qty: 1 }, { code: "GONE", qty: 1 }] }, ctx);
  assert.ok(ok.ok);
  assert.equal(ok.value.kind, "quote");
  assert.deepEqual(ok.value.items!.map((i) => [i.code, i.qty, i.price, i.inStock]), [["A1", 6, 9000, false], ["B1", 1, 4500, false]]);
  assert.equal(ok.value.estimate, 6 * 9000 + 4500);
  assert.equal(ok.value.contactBy, undefined);
  const bad = buildQuoteRequest({ name: "", phone: "123", lines: [] }, ctx);
  assert.ok(!bad.ok && bad.errors.length >= 3);
  const noEmail = buildQuoteRequest({ name: "Asha", phone: "9800000000", contactBy: "email", lines: [{ code: "A1", qty: 1 }] }, ctx);
  assert.ok(!noEmail.ok);
});
