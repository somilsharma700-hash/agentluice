/** Renders a JSON-LD block. `<` is escaped so page content can never
 * break out of the script tag. Deliberately sync with no headers()
 * read: reading request headers forced the homepage and FAQ into
 * dynamic no-store rendering, defeating their ISR revalidate.
 * application/ld+json is a data block browsers never execute, so it
 * needs no CSP nonce. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
