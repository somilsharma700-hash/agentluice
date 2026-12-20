// RFC 9116 security contact. Points at the public contact page so it
// stays correct when the real support address replaces the demo one.
export function GET() {
  const body = [
    "Contact: https://agentluice-six.vercel.app/contact",
    "Preferred-Languages: en, hi",
    "Canonical: https://agentluice-six.vercel.app/.well-known/security.txt",
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
