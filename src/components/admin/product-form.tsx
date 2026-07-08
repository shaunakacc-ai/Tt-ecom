"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/admin/products/actions";

type Subject = { id: string; name: string };

type ProductDefaults = {
  title: string;
  slug: string;
  description: string;
  level: string;
  examBoard: string;
  tier: string;
  priceGbp: string;
  subjectId: string;
  published: boolean;
};

const emptyDefaults: ProductDefaults = {
  title: "",
  slug: "",
  description: "",
  level: "GCSE",
  examBoard: "",
  tier: "",
  priceGbp: "4.99",
  subjectId: "",
  published: true,
};

export function ProductForm({
  subjects,
  action,
  defaults,
  submitLabel,
  requireFile,
}: {
  subjects: Subject[];
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  defaults?: Partial<ProductDefaults>;
  submitLabel: string;
  requireFile: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const values = { ...emptyDefaults, ...defaults };

  return (
    <form action={formAction} className="mt-6 flex max-w-xl flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Title
        <input
          name="title"
          required
          defaultValue={values.title}
          className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Slug (URL-friendly, unique)
        <input
          name="slug"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          defaultValue={values.slug}
          className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Description
        <textarea
          name="description"
          required
          rows={4}
          defaultValue={values.description}
          className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
        />
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Level
          <select
            name="level"
            defaultValue={values.level}
            className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
          >
            <option value="GCSE">GCSE</option>
            <option value="A_LEVEL">A-Level</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Exam board
          <input
            name="examBoard"
            required
            defaultValue={values.examBoard}
            placeholder="AQA, Edexcel, OCR…"
            className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Tier (optional)
          <input
            name="tier"
            defaultValue={values.tier}
            placeholder="Higher / Foundation"
            className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Price (GBP)
          <input
            name="priceGbp"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={values.priceGbp}
            className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        Subject
        <select
          name="subjectId"
          required
          defaultValue={values.subjectId}
          className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
        >
          <option value="" disabled>
            Select a subject
          </option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Resource file {requireFile ? "" : "(leave blank to keep existing file)"}
        <input
          name="file"
          type="file"
          required={requireFile}
          className="text-sm"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Cover image (optional)
        <input name="coverImage" type="file" accept="image/*" className="text-sm" />
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="published" defaultChecked={values.published} />
        Published (visible in the shop)
      </label>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 self-start rounded-md bg-foreground px-4 py-2 text-sm text-background hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
