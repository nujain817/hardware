import "server-only";
import type { Enquiry } from "../types.ts";
import { STORE } from "../store-config.ts";
import { formatINR } from "../services/pricing.ts";
import { absolute } from "../seo.ts";

/**
 * WhatsApp alert to the owner for every new lead, through Meta's WhatsApp Cloud API.
 * Switched on by these settings in Netlify (nothing is sent without them):
 *   WHATSAPP_TOKEN            permanent access token (Meta Business → System users)
 *   WHATSAPP_PHONE_NUMBER_ID  the sending number's ID (WhatsApp Manager → API Setup)
 *   WHATSAPP_ALERT_TO         number(s) that get the alert, comma-separated, with country code
 *                             (defaults to the store's WhatsApp number)
 *   WHATSAPP_TEMPLATE         approved Utility template name (default new_website_lead)
 *   WHATSAPP_TEMPLATE_LANG    its language code (default en)
 *   WHATSAPP_API_VERSION      Graph API version (default v23.0)
 *
 * The template must have five body variables, in this order:
 *   {{1}} kind of lead  {{2}} customer name  {{3}} mobile  {{4}} what they asked for  {{5}} link to the admin
 * Example body: "New {{1}} on the website from {{2}} ({{3}}): {{4}}. Open: {{5}}"
 */

const clean = (s: string, max: number) => s.replace(/[\n\t]+/g, " ").replace(/ {4,}/g, "   ").trim().slice(0, max) || "-";

/** The five values filled into the template. */
export function leadAlertParams(e: Enquiry): string[] {
  const kind = e.kind === "quote" ? "quote request" : e.kind === "notify" ? "back-in-stock request" : e.kind === "trade" ? "trade account application" : "Contact us request";
  const what =
    e.kind === "quote" && e.items?.length
      ? `${e.items.reduce((t, i) => t + i.qty, 0)} pieces, ${formatINR(e.estimate ?? 0)} at website prices${e.pin ? `, PIN ${e.pin}` : ""}`
      : `${e.lookingFor}${e.photo ? " (photo attached)" : ""}`;
  return [kind, clean(e.name, 60), clean(e.phone, 20), clean(what, 300), absolute(`/admin/enquiries?status=new`)];
}

export function whatsappAlertsOn(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

/** Sends the alert. Logs instead when WhatsApp isn't set up. Never throws. */
export async function sendLeadWhatsApp(e: Enquiry): Promise<void> {
  const params = leadAlertParams(e);
  const to = (process.env.WHATSAPP_ALERT_TO || STORE.whatsapp).split(",").map((n) => n.replace(/\D/g, "")).filter(Boolean);
  if (!whatsappAlertsOn()) {
    console.info(`[whatsapp] would alert ${to.join(", ")} about ${e.number}`);
    return;
  }
  const version = process.env.WHATSAPP_API_VERSION || "v23.0";
  const url = `https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  for (const number of to) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: number,
          type: "template",
          template: {
            name: process.env.WHATSAPP_TEMPLATE || "new_website_lead",
            language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
            components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
          },
        }),
      });
      if (!res.ok) console.error(`[whatsapp] alert for ${e.number} failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
    } catch (err) {
      console.error(`[whatsapp] alert for ${e.number} failed`, err);
    }
  }
}
