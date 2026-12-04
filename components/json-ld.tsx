/** Structured data for Google, as a JSON-LD script tag. */
export function JsonLd({ data }: { data: unknown }) {
  const json = JSON.stringify(data, (_k, v) => (v === undefined ? undefined : v)).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
