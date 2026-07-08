import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";
import { updateProduct } from "../../actions";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [product, subjects] = await Promise.all([
    db.product.findUnique({ where: { id } }),
    db.subject.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!product) notFound();

  const boundAction = updateProduct.bind(null, product.id);

  return (
    <div>
      <h2 className="text-lg font-semibold">Edit product</h2>
      <ProductForm
        subjects={subjects}
        action={boundAction}
        submitLabel="Save changes"
        requireFile={false}
        defaults={{
          title: product.title,
          slug: product.slug,
          description: product.description,
          level: product.level,
          examBoard: product.examBoard,
          tier: product.tier ?? "",
          priceGbp: (product.priceCents / 100).toFixed(2),
          subjectId: product.subjectId,
          published: product.published,
        }}
      />
    </div>
  );
}
