"use client";

import { useActionState, useState } from "react";
import { createDiscount, type ActionState } from "@/app/admin/discounts/actions";

export function DiscountForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    createDiscount,
    {},
  );
  const [type, setType] = useState<"PERCENT" | "AMOUNT">("PERCENT");

  return (
    <form action={formAction} className="mt-6 flex max-w-md flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        Code
        <input
          name="code"
          required
          placeholder="SUMMER10"
          className="rounded-md border border-black/15 px-3 py-2 uppercase dark:border-white/20"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Type
        <select
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as "PERCENT" | "AMOUNT")}
          className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
        >
          <option value="PERCENT">Percentage off</option>
          <option value="AMOUNT">Fixed amount off (GBP)</option>
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        {type === "PERCENT" ? "Percent off (1-100)" : "Amount off (GBP)"}
        <input
          name="amount"
          type="number"
          step={type === "PERCENT" ? "1" : "0.01"}
          min="0"
          required
          className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Max uses (optional)
        <input
          name="maxUses"
          type="number"
          min="1"
          className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Expires (optional)
        <input
          name="expiresAt"
          type="date"
          className="rounded-md border border-black/15 px-3 py-2 dark:border-white/20"
        />
      </label>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 self-start rounded-md bg-foreground px-4 py-2 text-sm text-background hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Saving…" : "Create code"}
      </button>
    </form>
  );
}
