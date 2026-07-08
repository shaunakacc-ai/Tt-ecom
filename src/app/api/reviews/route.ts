import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { reviewSchema } from "@/lib/validation";
import { userHasPurchased } from "@/lib/entitlements";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const { productId, rating, comment } = parsed.data;

  const purchased = await userHasPurchased(session.user.id, productId);
  if (!purchased) {
    return NextResponse.json(
      { error: "You can only review resources you've purchased" },
      { status: 403 },
    );
  }

  const review = await db.review.upsert({
    where: { productId_userId: { productId, userId: session.user.id } },
    update: { rating, comment },
    create: { productId, userId: session.user.id, rating, comment },
  });

  return NextResponse.json({ review }, { status: 201 });
}
