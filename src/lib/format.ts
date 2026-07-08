export function formatPrice(cents: number, currency: string = "gbp") {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

export function levelLabel(level: string) {
  return level === "A_LEVEL" ? "A-Level" : "GCSE";
}
