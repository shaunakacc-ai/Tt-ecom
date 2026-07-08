import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orderItemId: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { orderItemId } = await params;

  const orderItem = await db.orderItem.findUnique({
    where: { id: orderItemId },
    include: { order: true, product: true },
  });

  if (
    !orderItem ||
    orderItem.order.userId !== session.user.id ||
    orderItem.order.status !== "PAID"
  ) {
    return new Response("Not found", { status: 404 });
  }

  const storage = getStorage();

  try {
    const stream = await storage.getStream(orderItem.product.fileKey);
    const filename = `${orderItem.product.slug}${extname(orderItem.product.fileKey)}`;
    return new Response(stream, {
      headers: {
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Type": "application/octet-stream",
      },
    });
  } catch {
    return new Response("File unavailable", { status: 500 });
  }
}

function extname(key: string) {
  const idx = key.lastIndexOf(".");
  return idx === -1 ? "" : key.slice(idx);
}
