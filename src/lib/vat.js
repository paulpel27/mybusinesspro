// Dutch VAT: the category of a sales item decides the rate that is applied to
// every invoice line, and the invoice itself shows the tax total per rate.
import { VAT_CODES, round2 } from "@/lib/accounting";

export const VAT_CATEGORIES = {
  standard: { label: "Standard · 21%", rate: 21, vatCode: "21", hint: "Most goods and services" },
  reduced: { label: "Reduced · 9%", rate: 9, vatCode: "9", hint: "Food, books, medicine, personal care" },
  zero: { label: "Zero-rated · 0%", rate: 0, vatCode: "0", hint: "Exports and intra-EU supplies" },
  exempt: { label: "Exempt · no VAT", rate: 0, vatCode: "N", hint: "Healthcare, education, insurance" },
  eu_service: { label: "EU service · 0%", rate: 0, vatCode: "E", hint: "B2B services in another EU country" },
  reverse: { label: "Reverse charge · 21%", rate: 21, vatCode: "V", hint: "VAT is shifted to the customer" },
};

export const DEFAULT_VAT_CATEGORY = "standard";

export function categoryFromVatCode(vatCode) {
  const found = Object.entries(VAT_CATEGORIES).find(([, meta]) => meta.vatCode === vatCode);
  return found ? found[0] : DEFAULT_VAT_CATEGORY;
}

export function categoryOf(item) {
  return VAT_CATEGORIES[item?.vatCategory] ? item.vatCategory : DEFAULT_VAT_CATEGORY;
}

// Items saved before categories existed keep working through their VAT code.
export function vatCodeForItem(item) {
  const category = VAT_CATEGORIES[item?.vatCategory];
  if (category) return category.vatCode;
  return item?.vatCode || VAT_CATEGORIES[DEFAULT_VAT_CATEGORY].vatCode;
}

// Tax total per rate, for the summary block on the invoice document.
export function vatBreakdown(lines = []) {
  const groups = new Map();
  lines.forEach((line) => {
    const code = VAT_CODES[line.vatCode];
    if (!code || !code.rate || code.kind === "reverse") return;
    const current = groups.get(code.label) || { label: code.label, rate: code.rate, base: 0, vat: 0 };
    current.base = round2(current.base + line.net);
    current.vat = round2(current.vat + (line.net * code.rate) / 100);
    groups.set(code.label, current);
  });
  return [...groups.values()].sort((a, b) => b.rate - a.rate);
}