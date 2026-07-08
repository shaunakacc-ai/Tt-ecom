"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { discountCodeSchema } from "@/lib/validation";
import { requireAdminSession } from "@/lib/require-admin";

export type ActionState = { error?: string };

export async function createDiscount(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireAdminSession();
  if (!session) return { error: "Forbidden" };

  const amountRaw = Number(formData.get("amount") ?? 0);
  const type = String(formData.get("type") ?? "PERCENT");

  const parsed = discountCodeSchema.safeParse({
    code: String(formData.get("code") ?? ""),
    type,
    amount: type === "AMOUNT" ? Math.round(amountRaw * 100) : Math.round(amountRaw),
    maxUses: formData.get("maxUses") ? Number(formData.get("maxUses")) : null,
    expiresAt: formData.get("expiresAt") ? String(formData.get("expiresAt")) : null,
    active: true,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;

  if (data.type === "PERCENT" && data.amount > 100) {
    return { error: "Percentage discounts can't exceed 100%" };
  }

  const existing = await db.discountCode.findUnique({ where: { code: data.code } });
  if (existing) return { error: "That code already exists" };

  await db.discountCode.create({
    data: {
      code: data.code,
      type: data.type,
      amount: data.amount,
      maxUses: data.maxUses ?? null,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      active: true,
    },
  });

  revalidatePath("/admin/discounts");
  redirect("/admin/discounts");
}

export async function toggleDiscountActive(id: string, active: boolean) {
  const session = await requireAdminSession();
  if (!session) throw new Error("Forbidden");

  await db.discountCode.update({ where: { id }, data: { active } });
  revalidatePath("/admin/discounts");
}

export async function deleteDiscount(id: string) {
  const session = await requireAdminSession();
  if (!session) throw new Error("Forbidden");

  const inUse = await db.order.count({ where: { discountCodeId: id } });
  if (inUse > 0) {
    await db.discountCode.update({ where: { id }, data: { active: false } });
  } else {
    await db.discountCode.delete({ where: { id } });
  }

  revalidatePath("/admin/discounts");
}
