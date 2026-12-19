import { SAMPLE_PHOTOS } from "@/lib/sample-photos-data";

// Serves template sample photography. The repo push path is UTF-8 only,
// so public/samples/*.webp never reached the deployed origin; these
// bytes ship in the server bundle instead (see gen-sample-photos.mjs).
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const data = SAMPLE_PHOTOS[file];
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(data, "base64"), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
