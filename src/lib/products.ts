import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export type ProductFilters = {
  subject?: string;
  level?: string;
  examBoard?: string;
  tier?: string;
  q?: string;
};

export function buildProductWhere(filters: ProductFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { published: true };

  if (filters.subject) where.subject = { slug: filters.subject };
  if (filters.level === "GCSE" || filters.level === "A_LEVEL") {
    where.level = filters.level;
  }
  if (filters.examBoard) where.examBoard = filters.examBoard;
  if (filters.tier) where.tier = filters.tier;
  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q, mode: "insensitive" } },
      { description: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  return where;
}

export async function listProducts(filters: ProductFilters) {
  return db.product.findMany({
    where: buildProductWhere(filters),
    include: { subject: true, reviews: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function listSubjects() {
  return db.subject.findMany({ orderBy: { name: "asc" } });
}

export async function listTiers() {
  const rows = await db.product.findMany({
    where: { published: true, tier: { not: null } },
    distinct: ["tier"],
    select: { tier: true },
    orderBy: { tier: "asc" },
  });
  return rows.map((r) => r.tier).filter((t): t is string => !!t);
}

export async function listExamBoards() {
  const rows = await db.product.findMany({
    where: { published: true },
    distinct: ["examBoard"],
    select: { examBoard: true },
    orderBy: { examBoard: "asc" },
  });
  return rows.map((r) => r.examBoard);
}

export function averageRating(reviews: { rating: number }[]) {
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return sum / reviews.length;
}
