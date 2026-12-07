import type { Product } from "@/lib/types";

/**
 * Stand-in artwork until real photos arrive: a line drawing of the product's
 * kind, rendered in its metal (gold, chrome, matte black…) on a soft lit backdrop.
 */

type Kind =
  | "rain"
  | "handshower"
  | "faucet"
  | "tall"
  | "valve"
  | "wc"
  | "basin"
  | "sink"
  | "tub"
  | "drain"
  | "bar"
  | "mirror"
  | "hook"
  | "ring";

const RULES: [RegExp, Kind][] = [
  [/mirror/i, "mirror"],
  [/\b(robe hook|hook|knob|pull|hinge|closer)\b/i, "hook"],
  [/towel|paper holder|soap|tumbler|shelf|sconce/i, "bar"],
  [/\b(wc|toilet|seat cover|bidget|bidet|urinal)\b/i, "wc"],
  [/sink/i, "sink"],
  [/\b(bath ?tub|tub$|spa|jaccuzi|jacuzzi)\b|^free standing$/i, "tub"],
  [/basin|pedestal/i, "basin"],
  [/drain|trap|grid/i, "drain"],
  [/spout/i, "faucet"],
  [/\bhs\b|hand ?shower|hose|health faucet|wand|slide bar/i, "handshower"],
  [/\bsh\b|showerhead|shower head|raincan|ceiling|showerarm|shower arm|body jet/i, "rain"],
  [/pull-down|kitchen|bar\/prep|tall|gooseneck|ro faucet|rinser|tub filler/i, "tall"],
  [/lav|faucet|mixer|spout|bib|tap/i, "faucet"],
  [/trim|valve|diverter|rough|handle|cover plate|thermostat|sensor/i, "valve"],
];

export function artKind(p: Pick<Product, "subCategory" | "category" | "name" | "menu">): Kind {
  for (const field of [p.subCategory, p.category, p.name])
    for (const [re, k] of RULES) if (re.test(field ?? "")) return k;
  return p.menu === "Sanitaryware" ? "wc" : "ring";
}

/** Dark, light and mid stops for each metal. */
const METAL: Record<string, [string, string, string]> = {
  Gold: ["#7f5f27", "#f0d48f", "#a07c38"],
  Brass: ["#6f5626", "#dcbf72", "#8c6d32"],
  Bronze: ["#3f2c1c", "#a3805a", "#5b412a"],
  Copper: ["#6b3520", "#d48b60", "#86472a"],
  "Rose Gold": ["#7e4f40", "#ecbca7", "#99695a"],
  Black: ["#121110", "#5b5753", "#1f1e1c"],
  Nickel: ["#6f6b63", "#ebe6dc", "#8a857c"],
  Chrome: ["#7b8188", "#fbfcfd", "#959ba2"],
  "Stainless Steel": ["#767a7e", "#e4e6e8", "#8d9195"],
  Grey: ["#6d6f71", "#c6c8ca", "#828486"],
  White: ["#cfc8bc", "#ffffff", "#e4ded3"],
  Ceramic: ["#cdc5b8", "#ffffff", "#e6e0d5"],
  "Mixed finish": ["#1f1e1c", "#e3c58b", "#2b2a28"],
};

const CERAMIC: Kind[] = ["wc", "basin", "tub"];

type ArtProduct = Pick<Product, "code" | "name" | "menu" | "category" | "subCategory" | "finishFamily">;

function metalFor(p: ArtProduct, kind: Kind) {
  if (METAL[p.finishFamily] && p.finishFamily !== "White") return METAL[p.finishFamily];
  if (CERAMIC.includes(kind) || p.finishFamily === "White") return METAL.Ceramic;
  return METAL.Chrome;
}

const SHAPES: Record<Kind, (f: string) => React.ReactNode> = {
  faucet: (f) => (
    <g>
      <path fill={f} d="M88 158V98H58v10H46V93q0-10 10-10h32V66q0-8 12-8t12 8v92z" />
      <path fill={f} d="M104 60l36-16 3 6-34 17z" />
      <rect fill={f} x="80" y="156" width="40" height="6" rx="2" />
    </g>
  ),
  tall: (f) => (
    <g>
      <path fill="none" stroke={f} strokeWidth="11" strokeLinecap="round" d="M112 156V72a34 34 0 0 0-68 0v22" />
      <rect fill={f} x="38" y="92" width="12" height="16" rx="3" />
      <path fill={f} d="M118 110l26-6 1 6-27 8z" />
      <rect fill={f} x="100" y="154" width="24" height="8" rx="2" />
    </g>
  ),
  rain: (f) => (
    <g>
      <path fill="none" stroke={f} strokeWidth="6" d="M100 18v34" />
      <rect fill={f} x="90" y="14" width="20" height="6" rx="2" />
      <rect fill={f} x="36" y="52" width="128" height="10" rx="5" />
      <g stroke="#9fb4bd" strokeOpacity=".45" strokeWidth="1.2" strokeLinecap="round">
        {Array.from({ length: 15 }, (_, i) => {
          const x = 44 + i * 8;
          return <path key={i} d={`M${x} 70v${70 + ((i * 37) % 30)}`} strokeDasharray={`${10 + (i % 3) * 4} 7`} />;
        })}
      </g>
    </g>
  ),
  handshower: (f) => (
    <g>
      <path fill="none" stroke={f} strokeWidth="3" d="M118 150q40 30 46-40" />
      <path fill="none" stroke={f} strokeWidth="13" strokeLinecap="round" d="M118 150L96 74" />
      <ellipse fill={f} cx="90" cy="56" rx="30" ry="12" transform="rotate(-16 90 56)" />
      <g stroke="#9fb4bd" strokeOpacity=".45" strokeWidth="1.2" strokeLinecap="round">
        <path d="M66 74l-14 40M78 72l-10 44M90 70l-6 46M102 66l-2 48" strokeDasharray="9 6" />
      </g>
    </g>
  ),
  valve: (f) => (
    <g>
      <circle fill={f} cx="100" cy="100" r="58" />
      <circle fill="none" stroke="#000" strokeOpacity=".12" cx="100" cy="100" r="44" />
      <circle fill={f} stroke="#000" strokeOpacity=".15" cx="100" cy="100" r="14" />
      <path fill={f} stroke="#000" strokeOpacity=".15" d="M106 94l48-22 4 8-46 24z" />
    </g>
  ),
  wc: (f) => (
    <g>
      <rect fill="#000" fillOpacity=".08" x="150" y="30" width="6" height="120" />
      <path fill={f} stroke="#000" strokeOpacity=".08" d="M150 68H52q-14 0-14 12v6q2 42 52 50l-4 18h44l2-24q18-8 18-24z" />
      <rect fill={f} stroke="#000" strokeOpacity=".1" x="34" y="60" width="118" height="9" rx="4" />
    </g>
  ),
  basin: (f) => (
    <g>
      <path fill={f} stroke="#000" strokeOpacity=".08" d="M34 96h132q-4 52-66 54-62-2-66-54z" />
      <ellipse fill={f} stroke="#000" strokeOpacity=".1" cx="100" cy="96" rx="66" ry="12" />
      <ellipse fill="#000" fillOpacity=".06" cx="100" cy="97" rx="56" ry="8" />
      <rect fill="#000" fillOpacity=".1" x="10" y="150" width="180" height="3" />
    </g>
  ),
  sink: (f) => (
    <g>
      <path fill={f} d="M30 84h140l-10 60H40z" />
      <path fill="#000" fillOpacity=".12" d="M42 90h116l-8 46H50z" />
      <ellipse fill={f} cx="100" cy="128" rx="8" ry="3" />
      <rect fill={f} x="24" y="78" width="152" height="8" rx="2" />
    </g>
  ),
  tub: (f) => (
    <g>
      <path fill={f} stroke="#000" strokeOpacity=".08" d="M22 92h156q-2 56-58 62H80q-56-6-58-62z" />
      <ellipse fill={f} stroke="#000" strokeOpacity=".1" cx="100" cy="92" rx="78" ry="10" />
      <ellipse fill="#000" fillOpacity=".06" cx="100" cy="93" rx="70" ry="6" />
    </g>
  ),
  drain: (f) => (
    <g>
      <rect fill={f} x="46" y="46" width="108" height="108" rx="6" />
      <g fill="#000" fillOpacity=".22">
        {Array.from({ length: 7 }, (_, i) => <rect key={i} x="60" y={62 + i * 12} width="80" height="4" rx="2" />)}
      </g>
    </g>
  ),
  bar: (f) => (
    <g>
      <rect fill={f} x="34" y="94" width="132" height="7" rx="3.5" />
      <rect fill={f} x="30" y="84" width="12" height="26" rx="3" />
      <rect fill={f} x="158" y="84" width="12" height="26" rx="3" />
      <path fill="#d9cfc0" d="M60 101h60v54q-30 6-60 0z" opacity=".8" />
    </g>
  ),
  hook: (f) => (
    <g>
      <circle fill={f} cx="100" cy="66" r="20" />
      <path fill="none" stroke={f} strokeWidth="9" strokeLinecap="round" d="M100 80v52q0 14 16 14t16-14" />
    </g>
  ),
  mirror: (f) => (
    <g>
      <path fill="#e9eef0" stroke={f} strokeWidth="7" d="M58 160V74a42 42 0 0 1 84 0v86z" />
      <path fill="#fff" fillOpacity=".55" d="M70 140l50-70 10 6-50 70z" />
    </g>
  ),
  ring: (f) => <circle fill="none" stroke={f} strokeWidth="18" cx="100" cy="100" r="42" />,
};

/** Just the drawing, as an <svg>. Also used for the sharing-preview images. */
export function ArtSvg({ product, tone = "light", className, style }: { product: ArtProduct; tone?: "light" | "dark" | "clear"; className?: string; style?: React.CSSProperties }) {
  const kind = artKind(product);
  const [dark, light, mid] = metalFor(product, kind);
  const id = `m-${product.code.replace(/[^A-Za-z0-9]/g, "")}-${tone}`;
  const f = `url(#${id})`;
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={dark} />
          <stop offset=".48" stopColor={light} />
          <stop offset=".62" stopColor={light} stopOpacity=".92" />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
        <filter id={`${id}-b`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <ellipse cx="100" cy="166" rx="62" ry="6" fill="#000" opacity={tone === "light" ? 0.14 : 0.5} filter={`url(#${id}-b)`} />
      {SHAPES[kind](f)}
    </svg>
  );
}

export function ProductArt({ product, tone = "light", className = "" }: { product: ArtProduct & { brand?: string; finish?: string }; tone?: "light" | "dark" | "clear"; className?: string }) {
  const label = [product.brand && product.brand !== "General" ? product.brand : "", product.name, product.finish ? `in ${product.finish}` : ""].filter(Boolean).join(" ");
  return (
    <div
      className={`w-full relative overflow-hidden ${tone === "clear" ? "" : tone === "dark" ? "bg-[radial-gradient(ellipse_at_50%_35%,#3d3d39,#20211f_75%)]" : "bg-[radial-gradient(ellipse_at_50%_30%,#faf8f4,#e8e1d5_78%)]"} ${className}`}
      role="img"
      aria-label={`${label} (illustration, photo coming soon)`}
    >
      <ArtSvg product={product} tone={tone} className="absolute inset-[14%] w-[72%] h-[72%] transition-transform duration-700 ease-out group-hover:scale-[1.05]" />
    </div>
  );
}
