import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";
import { createProduct } from "../actions";

export default async function NewProductPage() {
  const subjects = await db.subject.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <h2 className="text-lg font-semibold">New product</h2>
      <ProductForm
        subjects={subjects}
        action={createProduct}
        submitLabel="Create product"
        requireFile
      />
    </div>
  );
}
