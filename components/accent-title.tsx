/** A banner title in the home-hero style: the last word set in gold italics. */
export function AccentTitle({ text }: { text: string }) {
  const i = text.trimEnd().lastIndexOf(" ");
  if (i < 0) return <em className="text-gold">{text}</em>;
  return <>{text.slice(0, i)} <em className="text-gold">{text.slice(i + 1)}</em></>;
}
