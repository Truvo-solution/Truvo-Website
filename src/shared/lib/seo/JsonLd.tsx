/** Invisible page facts for search engines. Escaping "<" keeps CMS text from closing the script. */
export function JsonLd({ data }: { data: ReadonlyArray<Record<string, unknown>> }) {
  if (data.length === 0) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(
          /</g,
          '\\u003c',
        ),
      }}
    />
  );
}
