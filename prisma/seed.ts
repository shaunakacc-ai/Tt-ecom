import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const db = new PrismaClient({ adapter });

const STORAGE_DIR = process.env.LOCAL_STORAGE_DIR ?? "./storage";

function writePlaceholderFile(key: string, contents: string) {
  const fullPath = path.join(STORAGE_DIR, key);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, contents);
}

const subjects = [
  { name: "Mathematics", slug: "mathematics" },
  { name: "Physics", slug: "physics" },
  { name: "Chemistry", slug: "chemistry" },
  { name: "Biology", slug: "biology" },
  { name: "English Language", slug: "english-language" },
  { name: "English Literature", slug: "english-literature" },
  { name: "Computer Science", slug: "computer-science" },
  { name: "Business Studies", slug: "business-studies" },
  { name: "Geography", slug: "geography" },
  { name: "History", slug: "history" },
];

const examBoards = ["AQA", "Edexcel", "OCR", "WJEC"];

type ProductSeed = {
  title: string;
  slug: string;
  description: string;
  level: "GCSE" | "A_LEVEL";
  examBoard: string;
  tier: string | null;
  priceCents: number;
};

function productsForSubject(subjectSlug: string, subjectName: string): ProductSeed[] {
  const items: ProductSeed[] = [];
  examBoards.slice(0, 2).forEach((board, i) => {
    items.push({
      title: `${subjectName} GCSE Complete Revision Notes (${board})`,
      slug: `${subjectSlug}-gcse-notes-${board.toLowerCase()}`,
      description: `Full set of concise, exam-focused revision notes covering the entire ${board} GCSE ${subjectName} specification, including worked examples and key definitions.`,
      level: "GCSE",
      examBoard: board,
      tier: i % 2 === 0 ? "Higher" : "Foundation",
      priceCents: 499,
    });
    items.push({
      title: `${subjectName} A-Level Topic Question Pack (${board})`,
      slug: `${subjectSlug}-alevel-questions-${board.toLowerCase()}`,
      description: `A curated bank of exam-style questions with full mark schemes for ${board} A-Level ${subjectName}, organised by topic for targeted practice.`,
      level: "A_LEVEL",
      examBoard: board,
      tier: null,
      priceCents: 699,
    });
  });
  return items;
}

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  await db.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "Store Admin",
      passwordHash,
      role: "ADMIN",
    },
  });

  const buyer = await db.user.upsert({
    where: { email: "student@example.com" },
    update: {},
    create: {
      email: "student@example.com",
      name: "Demo Student",
      passwordHash,
      role: "USER",
    },
  });

  writePlaceholderFile(
    "previews/sample-preview.txt",
    "This is a sample preview excerpt of the resource. Purchase to unlock the full document.\n",
  );

  const createdProducts: { id: string; priceCents: number }[] = [];

  for (const subjectDef of subjects) {
    const subject = await db.subject.upsert({
      where: { slug: subjectDef.slug },
      update: {},
      create: subjectDef,
    });

    for (const p of productsForSubject(subjectDef.slug, subjectDef.name)) {
      const fileKey = `products/${p.slug}.txt`;
      writePlaceholderFile(
        fileKey,
        `${p.title}\n\n${p.description}\n\n[This is placeholder content standing in for the real PDF/document.]\n`,
      );

      const product = await db.product.upsert({
        where: { slug: p.slug },
        update: {},
        create: {
          title: p.title,
          slug: p.slug,
          description: p.description,
          level: p.level,
          examBoard: p.examBoard,
          tier: p.tier,
          priceCents: p.priceCents,
          fileKey,
          previewKey: "previews/sample-preview.txt",
          subjectId: subject.id,
        },
      });
      createdProducts.push({ id: product.id, priceCents: product.priceCents });
    }
  }

  // Give the demo student a completed order for the first two products so
  // downloads / reviews can be exercised immediately after seeding.
  const purchased = createdProducts.slice(0, 2);
  const total = purchased.reduce((sum, p) => sum + p.priceCents, 0);

  const existingOrder = await db.order.findFirst({
    where: { userId: buyer.id, status: "PAID" },
  });

  if (!existingOrder) {
    await db.order.create({
      data: {
        userId: buyer.id,
        status: "PAID",
        totalCents: total,
        items: {
          create: purchased.map((p) => ({
            productId: p.id,
            priceCents: p.priceCents,
          })),
        },
      },
    });
  }

  await db.discountCode.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: {
      code: "WELCOME10",
      type: "PERCENT",
      amount: 10,
      active: true,
    },
  });

  console.log("Seed complete.");
  console.log(`Admin login:   admin@example.com / password123`);
  console.log(`Student login: student@example.com / password123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
