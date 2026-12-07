import "server-only";
import { formatINR } from "../services/pricing.ts";
import type { Enquiry, Order } from "../types.ts";
import { isPlaceholder, STORE } from "../store-config.ts";
import { absolute } from "../seo.ts";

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

/** Sends one email through Resend. Logs instead when email isn't set up. */
async function send(msg: { to: string[]; subject: string; html: string; replyTo?: string }, what: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  const to = msg.to.filter(Boolean);
  if (!to.length) return false;
  if (!key || !from) {
    console.info(`[email] would send ${what} to ${to.join(", ")}`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject: msg.subject, html: msg.html, ...(msg.replyTo ? { reply_to: msg.replyTo } : {}) }),
  });
  if (!res.ok) console.error(`[email] ${what} failed: ${res.status}`);
  return res.ok;
}

const orderLink = (o: Order) => `<p><a href="${absolute(`/account/orders/${o.id}`)}">View your order</a></p>`;
const signoff = () => `<p>${esc(STORE.name)}${isPlaceholder(STORE.phone) ? "" : ` · ${esc(STORE.phone)}`}</p>`;

/** What the customer is told at each step. */
export function statusEmail(o: Order): { subject: string; html: string } | null {
  const hi = `<p>Hello ${esc(o.customer.name)},</p>`;
  const items = `<ul>${o.lines.map((l) => `<li>${esc(l.name)} (${esc(l.finish)}) × ${l.qty}</li>`).join("")}</ul>`;
  switch (o.status) {
    case "packed":
      return {
        subject: `Order ${o.number} is packed`,
        html: `${hi}<p>Your order <b>${esc(o.number)}</b> is packed${o.delivery === "pickup" ? " and ready to collect from our showroom" : " and will be on its way soon"}.</p>${items}${orderLink(o)}${signoff()}`,
      };
    case "dispatched": {
      const t = o.tracking;
      const track = t
        ? `<p>Courier: <b>${esc(t.courier)}</b><br>Tracking number: <b>${esc(t.number)}</b>${t.url ? `<br><a href="${esc(t.url)}">Track your parcel</a>` : ""}</p>`
        : "";
      return {
        subject: `Order ${o.number} is on its way`,
        html: `${hi}<p>Your order <b>${esc(o.number)}</b> has left our store.</p>${track}${items}<p>Please check fragile items such as basins and WCs when they arrive, and tell us within 48 hours if anything is damaged.</p>${orderLink(o)}${signoff()}`,
      };
    }
    case "delivered":
      return {
        subject: `Order ${o.number} is delivered`,
        html: `${hi}<p>Your order <b>${esc(o.number)}</b> is ${o.delivery === "pickup" ? "collected" : "delivered"}. Thank you for shopping with us.</p>${orderLink(o)}${signoff()}`,
      };
    case "cancelled": {
      const refund = o.payment === "online" && o.paid ? `<p>Your payment of ${formatINR(o.total)} will be refunded to the way you paid. We'll email you when it's done.</p>` : "";
      return {
        subject: `Order ${o.number} is cancelled`,
        html: `${hi}<p>Your order <b>${esc(o.number)}</b> is cancelled${o.cancellation?.by === "customer" ? " as you asked" : ""}.</p>${refund}${orderLink(o)}${signoff()}`,
      };
    }
    default:
      return null;
  }
}

/** Tells the customer their order moved on. The owner gets a copy when the customer cancels. */
export async function sendStatusEmail(o: Order): Promise<void> {
  const mail = statusEmail(o);
  if (!mail) return;
  const owner = o.status === "cancelled" && o.cancellation?.by === "customer" ? process.env.OWNER_EMAIL : undefined;
  await send({ to: [o.customer.email], ...mail }, `${o.status} email for ${o.number}`);
  if (owner) {
    const why = o.cancellation?.reason ? `<p>Reason given: ${esc(o.cancellation.reason)}</p>` : "";
    await send({ to: [owner], subject: `Customer cancelled order ${o.number}`, html: `<p>${esc(o.customer.name)} (${esc(o.customer.phone)}) cancelled order <b>${esc(o.number)}</b>, ${formatINR(o.total)}.</p>${why}${o.payment === "online" && o.paid ? "<p>This order was paid online: a refund is due.</p>" : ""}` }, `cancellation notice for ${o.number}`);
  }
}

/** Refund confirmation to the customer. */
export async function sendRefundEmail(o: Order): Promise<void> {
  if (!o.refund) return;
  await send({
    to: [o.customer.email],
    subject: `Refund for order ${o.number}`,
    html: `<p>Hello ${esc(o.customer.name)},</p><p>We've refunded <b>${formatINR(o.refund.amount)}</b> for order <b>${esc(o.number)}</b> by ${esc(o.refund.method)}${o.refund.reference ? ` (reference ${esc(o.refund.reference)})` : ""}. Banks can take 5 to 7 working days to show it.</p>${signoff()}`,
  }, `refund email for ${o.number}`);
}

/** Back-in-stock note to a customer who asked to be told. */
export async function sendBackInStockEmail(e: Enquiry, product: { name: string; finish: string; slug: string }): Promise<boolean> {
  if (!e.email) return false;
  const link = `<p><a href="${absolute(`/p/${product.slug}`)}">See it on our website</a></p>`;
  return send({
    to: [e.email],
    subject: `Back in stock: ${product.name}`,
    html: `<p>Hello ${esc(e.name)},</p><p>Good news: <b>${esc(product.name)}</b> (${esc(product.finish)}) is back in stock. Stock is limited, so order soon if you'd like it.</p>${link}${signoff()}`,
  }, `back-in-stock email for ${e.code}`);
}

/** A new quote request: the list to the owner (reply goes to the customer), and a copy to the customer. */
export async function sendQuoteEmails(e: Enquiry): Promise<void> {
  const items = e.items ?? [];
  const rows = items
    .map((i) => `<tr><td>${esc(i.brand)} ${esc(i.name)}<br><small>${esc(i.finish)} · ${esc(i.code)}${i.inStock ? "" : " · to order in"}</small></td><td align="center">${i.qty}</td><td align="right">${formatINR(i.price * i.qty)}</td></tr>`)
    .join("");
  const table = `<table width="100%" cellpadding="6" style="border-collapse:collapse"><tr><th align="left">Product</th><th>Qty</th><th align="right">At website price</th></tr>${rows}<tr><td colspan="2"><b>Total (incl. GST, before delivery)</b></td><td align="right"><b>${formatINR(e.estimate ?? 0)}</b></td></tr></table>`;
  const how = { call: "a phone call", whatsapp: "WhatsApp", email: "email" }[e.contactBy ?? "call"];
  const who = `<p><b>${esc(e.name)}</b> · ${esc(e.phone)}${e.email ? ` · ${esc(e.email)}` : ""}${e.city ? ` · ${esc(e.city)}` : ""}${e.pin ? ` · PIN ${esc(e.pin)}` : ""}<br>Prefers ${how}.</p>${e.details ? `<p>Note: ${esc(e.details)}</p>` : ""}`;
  await send({ to: [process.env.OWNER_EMAIL ?? ""], replyTo: e.email || undefined, subject: `New quote request ${e.number}: ${formatINR(e.estimate ?? 0)}, ${e.name}`, html: `${who}${table}` }, `quote ${e.number} to the owner`);
  if (e.email)
    await send({
      to: [e.email],
      subject: `We've received your quote request ${e.number}`,
      html: `<p>Hello ${esc(e.name)},</p><p>Thank you. We'll get back to you by ${how} with our best price, delivery cost and timing. Your reference is <b>${esc(e.number)}</b>.</p>${table}${signoff()}`,
    }, `quote ${e.number} copy to the customer`);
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
