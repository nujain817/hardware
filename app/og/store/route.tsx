import { storeCard } from "@/lib/og";

/** The shop's own sharing-preview picture (home page and listing pages). */
export function GET() {
  return storeCard();
}
