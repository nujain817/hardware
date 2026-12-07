"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "./cart-context";
import { inr, useQuote } from "./use-quote";
import { STORE } from "@/lib/store-config";

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void };
  }
}

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't load Razorpay"));
    document.body.appendChild(s);
  });
}

const STATES = ["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"];

export function CheckoutForm({ name, testPayments, onlinePayments }: { name: string; testPayments: boolean; onlinePayments: boolean }) {
  const { lines, ready, clear } = useCart();
  const router = useRouter();
  const [form, setForm] = useState({ name, phone: "", line1: "", line2: "", city: "", state: "", pin: "", gstin: "" });
  const [delivery, setDelivery] = useState<"pickup" | "local" | "courier">("pickup");
  const [payment, setPayment] = useState<"online" | "cod">(onlinePayments ? "online" : "cod");
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [testOrder, setTestOrder] = useState<string | null>(null);
  const quote = useQuote(lines, ready, form.pin.length === 6 ? form.pin : "");

  if (!ready || (lines.length && !quote)) return <p className="text-muted">Loading…</p>;
  if (!lines.length) return <p className="text-muted">Your bag is empty. <Link href="/" className="underline">Continue shopping</Link></p>;

  const opts = quote!.delivery;
  const chosen = opts?.find((o) => o.method === delivery);
  const fee = chosen?.available ? chosen.fee : 0;
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  function finish(orderId: string) {
    clear();
    router.push(`/account/orders/${orderId}?placed=1`);
  }

  async function confirmTest(orderId: string) {
    setBusy(true);
    const r = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, test: true }) });
    setBusy(false);
    if (r.ok) finish(orderId);
    else setErrors([(await r.json()).error ?? "Payment failed."]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines,
          customer: { name: form.name, phone: form.phone },
          address: { line1: form.line1, line2: form.line2, city: form.city, state: form.state, pin: form.pin },
          gstin: form.gstin,
          delivery,
          payment,
        }),
      });
      const j = await r.json();
      if (!r.ok) {
        if (r.status === 401) router.push("/login?next=/checkout");
        setErrors(j.errors ?? ["Something went wrong."]);
        return;
      }
      if (j.next === "done") return finish(j.orderId);
      if (j.next === "test-payment") return setTestOrder(j.orderId);
      await loadRazorpay();
      const rz = new window.Razorpay!({
        key: j.razorpay.key,
        order_id: j.razorpay.orderId,
        amount: j.razorpay.amount,
        currency: "INR",
        name: STORE.name,
        prefill: { name: j.razorpay.name, email: j.razorpay.email, contact: j.razorpay.phone },
        theme: { color: "#2B2724" },
        handler: async (resp: Record<string, string>) => {
          const v = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: j.orderId, ...resp }) });
          if (v.ok) finish(j.orderId);
          else setErrors(["We couldn't confirm your payment. If money was taken, contact us with your order details."]);
        },
      });
      rz.on("payment.failed", () => setErrors(["Payment failed. You can try again or choose cash on delivery."]));
      rz.open();
    } catch {
      setErrors(["Couldn't reach the store. Check your connection and try again."]);
    } finally {
      setBusy(false);
    }
  }

  if (testOrder)
    return (
      <div className="max-w-[520px] border border-line p-8 bg-sand">
        <p className="eyebrow mb-3">Preview payment</p>
        <p className="mb-6">Razorpay isn&apos;t connected yet, so this is a test payment of <b>{inr(quote!.subtotal + fee)}</b>. No money moves.</p>
        <button className="btn w-full" disabled={busy} onClick={() => confirmTest(testOrder)}>Complete test payment</button>
        {errors.map((e) => <p key={e} className="text-sale text-sm mt-3">{e}</p>)}
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-12 lg:grid-cols-[1fr_360px]">
      <div className="space-y-10">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-6 flex items-baseline gap-4"><span className="font-display text-3xl text-bronze">01</span><span className="eyebrow">Contact and delivery address</span></legend>
          <label className="text-sm">Full name<input required value={form.name} onChange={set("name")} className="field mt-1" autoComplete="name" /></label>
          <label className="text-sm">Mobile number<input required value={form.phone} onChange={set("phone")} className="field mt-1" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" /></label>
          <label className="text-sm sm:col-span-2">Address<input required value={form.line1} onChange={set("line1")} className="field mt-1" autoComplete="address-line1" placeholder="House, street, area" /></label>
          <label className="text-sm sm:col-span-2">Landmark (optional)<input value={form.line2} onChange={set("line2")} className="field mt-1" autoComplete="address-line2" /></label>
          <label className="text-sm">City<input required value={form.city} onChange={set("city")} className="field mt-1" autoComplete="address-level2" /></label>
          <label className="text-sm">State
            <select required value={form.state} onChange={set("state")} className="field mt-1">
              <option value="">Choose…</option>
              {STATES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="text-sm">PIN code<input required value={form.pin} onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 6) })} className="field mt-1" inputMode="numeric" autoComplete="postal-code" /></label>
          <label className="text-sm">GSTIN for business invoice (optional)<input value={form.gstin} onChange={set("gstin")} className="field mt-1 uppercase" maxLength={15} /></label>
        </fieldset>

        <fieldset>
          <legend className="mb-6 flex items-baseline gap-4"><span className="font-display text-3xl text-bronze">02</span><span className="eyebrow">Delivery</span></legend>
          {!opts && <p className="text-sm text-muted">Enter your PIN code to see delivery options.</p>}
          <div className="space-y-2">
            {opts?.map((o) => (
              <label key={o.method} className={`flex justify-between gap-4 border p-4 ${delivery === o.method ? "border-ink bg-white" : "border-line bg-white/40"} transition-colors ${o.available ? "cursor-pointer" : "opacity-50"}`}>
                <span className="flex gap-3 items-center">
                  <input type="radio" name="delivery" disabled={!o.available} checked={delivery === o.method} onChange={() => setDelivery(o.method)} />
                  {o.label}
                  {!o.available && o.note && <span className="text-xs text-muted">({o.note})</span>}
                </span>
                <span>{o.available ? (o.fee ? inr(o.fee) : "Free") : ""}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-6 flex items-baseline gap-4"><span className="font-display text-3xl text-bronze">03</span><span className="eyebrow">Payment</span></legend>
          <div className="space-y-2">
            {([["online", "Pay online: UPI, cards, net banking"], ["cod", "Cash on delivery"]] as const).filter(([v]) => onlinePayments || v === "cod").map(([v, label]) => (
              <label key={v} className={`flex gap-3 items-center border p-4 cursor-pointer ${payment === v ? "border-ink bg-white" : "border-line bg-white/40"} transition-colors`}>
                <input type="radio" name="payment" checked={payment === v} onChange={() => setPayment(v)} />
                {label}
              </label>
            ))}
          </div>
          {testPayments && payment === "online" && <p className="text-xs text-muted mt-2">Preview: online payment is simulated until Razorpay is connected.</p>}
        </fieldset>
      </div>

      <aside className="bg-sand border border-line p-7 h-fit space-y-3 text-sm lg:sticky lg:top-40">
        <p className="eyebrow mb-2">Order summary</p>
        {quote!.items.map((i) => i.available && (
          <p key={i.code} className="flex justify-between gap-4"><span>{i.name} × {i.qty}</span><span>{inr(i.price * i.qty)}</span></p>
        ))}
        <p className="flex justify-between border-t border-line pt-3"><span>Subtotal</span><span>{inr(quote!.subtotal)}</span></p>
        <p className="flex justify-between"><span>Delivery</span><span>{chosen?.available ? (fee ? inr(fee) : "Free") : "—"}</span></p>
        <p className="flex justify-between items-baseline border-t border-line pt-4"><span className="font-medium">Total (incl. GST)</span><span className="font-display text-3xl">{inr(quote!.subtotal + fee)}</span></p>
        {errors.length > 0 && <ul className="text-sale space-y-1" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        <button className="btn w-full mt-3" disabled={busy || !chosen?.available}>{busy ? "Placing order…" : payment === "cod" ? "Place order" : "Pay and place order"}</button>
      </aside>
    </form>
  );
}
