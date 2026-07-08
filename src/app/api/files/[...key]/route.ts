import { getStorage } from "@/lib/storage";

// Only ever serves the public prefixes (cover images, preview excerpts).
// Paid product files live under "products/" and are only ever streamed by
// /api/download after an entitlement check — never through this route.
const PUBLIC_PREFIXES = ["covers/", "previews/"];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key } = await params;
  const joined = key.join("/");

  if (!PUBLIC_PREFIXES.some((prefix) => joined.startsWith(prefix))) {
    return new Response("Not found", { status: 404 });
  }

  const storage = getStorage();

  try {
    const stream = await storage.getStream(joined);
    return new Response(stream);
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
