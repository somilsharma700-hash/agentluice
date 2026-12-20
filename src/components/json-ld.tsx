import { headers } from "next/headers";

/** Renders a JSON-LD block. `<` is escaped so page content can never
 * break out of the script tag. Carries the per-request CSP nonce. */
export async function JsonLd({ data }: { data: object }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <script
      type="application/ld+json"
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
