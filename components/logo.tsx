import { STORE } from "@/lib/store-config";

/**
 * The Sovelle logo: the name in widely spaced serif capitals between two thin
 * champagne-gold rules, with the tagline in spaced gold small capitals below.
 * tone "ink" is for ivory backgrounds, "cream" for charcoal ones.
 */
export function Logo({ tone = "ink", size = "md", tagline = true }: { tone?: "ink" | "cream"; size?: "sm" | "md" | "lg"; tagline?: boolean }) {
  const s = {
    sm: { name: "text-[19px] tracking-[0.42em] pl-[0.42em]", rule: "w-[150px]", gap: "gap-[5px]", tag: "text-[6.5px] tracking-[0.34em] pl-[0.34em] mt-[5px]" },
    md: { name: "text-[22px] sm:text-[30px] tracking-[0.42em] pl-[0.42em]", rule: "w-[170px] sm:w-[232px]", gap: "gap-[5px] sm:gap-[7px]", tag: "text-[7px] sm:text-[8.5px] tracking-[0.34em] pl-[0.34em] mt-[5px] sm:mt-[7px]" },
    lg: { name: "text-[34px] tracking-[0.42em] pl-[0.42em]", rule: "w-[262px]", gap: "gap-[9px]", tag: "text-[9.5px] tracking-[0.36em] pl-[0.36em] mt-[10px]" },
  }[size];
  const nameColor = tone === "ink" ? "text-ink" : "text-cream";
  const tagColor = tone === "ink" ? "text-bronze" : "text-gold";
  return (
    <span className="inline-flex flex-col items-center leading-none" aria-label={`${STORE.name}, ${STORE.tagline}`}>
      <span className={`flex flex-col items-center ${s.gap}`} aria-hidden="true">
        <span className={`block h-px bg-gold ${s.rule}`} />
        <span className={`font-display font-normal uppercase ${nameColor} ${s.name}`}>{STORE.name}</span>
        <span className={`block h-px bg-gold ${s.rule}`} />
      </span>
      {tagline && <span aria-hidden="true" className={`uppercase font-medium ${tagColor} ${s.tag}`}>{STORE.tagline}</span>}
    </span>
  );
}
