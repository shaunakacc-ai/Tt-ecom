"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getStorage } from "@/lib/storage";
import { productSchema } from "@/lib/validation";
import { requireAdminSession } from "@/lib/require-admin";

export type ActionState = { error?: string };

function extname(name: string) {
  const idx = name.lastIndexOf(".");
  return idx === -1 ? "" : name.slice(idx);
}

function parseProductForm(formData: FormData) {
  return productSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),
    level: String(formData.get("level") ?? ""),
    examBoard: String(formData.get("examBoard") ?? ""),
    tier: formData.get("tier") ? String(formData.get("tier")) : null,
    priceCents: Math.round(Number(formData.get("priceGbp") ?? 0) * 100),
    subjectId: String(formData.get("subjectId") ?? ""),
    published: formData.get("published") === "on",
  });
}

export async function createProduct(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireAdminSession();
  if (!session) return { error: "Forbidden" };

  const parsed = parseProductForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;

  const existing = await db.product.findUnique({ where: { slug: data.slug } });
  if (existing) return { error: "That slug is already in use" };

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File) || fileEntry.size === 0) {
    return { error: "A resource file is required" };
  }

  const storage = getStorage();
  const fileKey = `products/${data.slug}-${Date.now()}${extname(fileEntry.name)}`;
  await storage.put(
    fileKey,
    Buffer.from(await fileEntry.arrayBuffer()),
    fileEntry.type,
  );

  let coverImageKey: string | null = null;
  const coverEntry = formData.get("coverImage");
  if (coverEntry instanceof File && coverEntry.size > 0) {
    coverImageKey = `covers/${data.slug}-${Date.now()}${extname(coverEntry.name)}`;
    await storage.put(
      coverImageKey,
      Buffer.from(await coverEntry.arrayBuffer()),
      coverEntry.type,
    );
  }

  await db.product.create({
    data: {
      title: data.title,
      slug: data.slug,
      description: data.description,
      level: data.level,
      examBoard: data.examBoard,
      tier: data.tier ?? null,
      priceCents: data.priceCents,
      subjectId: data.subjectId,
      published: data.published ?? true,
      fileKey,
      coverImageKey,
    },
  });

  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function updateProduct(
  productId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireAdminSession();
  if (!session) return { error: "Forbidden" };

  const parsed = parseProductForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;

  const existing = await db.product.findUnique({ where: { id: productId } });
  if (!existing) return { error: "Product not found" };

  const slugOwner = await db.product.findUnique({ where: { slug: data.slug } });
  if (slugOwner && slugOwner.id !== productId) {
    return { error: "That slug is already in use" };
  }

  const storage = getStorage();

  let fileKey = existing.fileKey;
  const fileEntry = formData.get("file");
  if (fileEntry instanceof File && fileEntry.size > 0) {
    fileKey = `products/${data.slug}-${Date.now()}${extname(fileEntry.name)}`;
    await storage.put(
      fileKey,
      Buffer.from(await fileEntry.arrayBuffer()),
      fileEntry.type,
    );
  }

  let coverImageKey = existing.coverImageKey;
  const coverEntry = formData.get("coverImage");
  if (coverEntry instanceof File && coverEntry.size > 0) {
    coverImageKey = `covers/${data.slug}-${Date.now()}${extname(coverEntry.name)}`;
    await storage.put(
      coverImageKey,
      Buffer.from(await coverEntry.arrayBuffer()),
      coverEntry.type,
    );
  }

  await db.product.update({
    where: { id: productId },
    data: {
      title: data.title,
      slug: data.slug,
      description: data.description,
      level: data.level,
      examBoard: data.examBoard,
      tier: data.tier ?? null,
      priceCents: data.priceCents,
      subjectId: data.subjectId,
      published: data.published ?? true,
      fileKey,
      coverImageKey,
    },
  });

  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function togglePublish(productId: string, published: boolean) {
  const session = await requireAdminSession();
  if (!session) throw new Error("Forbidden");

  await db.product.update({ where: { id: productId }, data: { published } });
  revalidatePath("/admin/products");
}

export async function deleteProduct(productId: string) {
  const session = await requireAdminSession();
  if (!session) throw new Error("Forbidden");

  const orderItemCount = await db.orderItem.count({ where: { productId } });
  if (orderItemCount > 0) {
    // Preserve order history integrity — archive instead of deleting.
    await db.product.update({ where: { id: productId }, data: { published: false } });
  } else {
    await db.product.delete({ where: { id: productId } });
  }

  revalidatePath("/admin/products");
}
