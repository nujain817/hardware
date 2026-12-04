import "server-only";
import { formatINR } from "../services/pricing.ts";
import type { Enquiry, Order } from "../types.ts";
import { STORE } from "../store-config.ts";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function orderHtml(o: Order): string {
  const rows = o.lines
    .map(
      (l) =>
        `<tr><td>${esc(l.name)} (${esc(l.finish)}) × ${l.qty}</td><td align="right">${formatINR(l.unitPrice * l.qty)}</td></tr>`,
    )
    .join("");
  return `<h2>Thank you, ${esc(o.customer.name)}</h2>
<p>Order <b>${esc(o.number)}</b> is confirmed. Payment: ${o.payment === "cod" ? "cash on delivery" : "paid online"}.</p>
<table width="100%">${rows}
<tr><td>Delivery</td><td align="right">${formatINR(o.deliveryTotal)}</td></tr>
<tr><td><b>Total (incl. GST)</b></td><td align="right"><b>${formatINR(o.total)}</b></td></tr></table>
<p>${esc(STORE.name)} · ${esc(STORE.address)}</p>`;
}

/** Order confirmation to the customer and a copy to the owner. Logs instead when email isn't set up. */
export async function sendOrderEmails(o: Order): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  const to = [o.customer.email, process.env.OWNER_EMAIL].filter(Boolean) as string[];
  if (!key || !from) {
    console.info(`[email] would send order ${o.number} to ${to.join(", ")}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject: `Order ${o.number} confirmed`, html: orderHtml(o) }),
  });
  if (!res.ok) console.error(`[email] order ${o.number} failed: ${res.status}`);
}

/** Tells the owner about a new product enquiry. Logs instead when email isn't set up. */
export async function sendEnquiryEmail(e: Enquiry): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  const to = process.env.OWNER_EMAIL;
  if (!key || !from || !to) {
    console.info(`[email] would send enquiry ${e.number} to the owner`);
    return;
  }
  const rows = (
    [["Name", e.name], ["Mobile", e.phone], ["Email", e.email], ["City", e.city], ["Looking for", e.lookingFor], ["Brand", e.brand], ["Quantity", e.quantity], ["Details", e.details], ["Came from", e.source]] as const
  )
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`)
    .join("");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], ...(e.email ? { reply_to: e.email } : {}), subject: `New enquiry ${e.number}: ${e.lookingFor.slice(0, 60)}`, html: `<table>${rows}</table>` }),
  });
  if (!res.ok) console.error(`[email] enquiry ${e.number} failed: ${res.status}`);
}
