// Business cost tracking: categories, the VAT split and the totals a tax return
// and an accountant need.

export const COST_CATEGORIES = {
  office: { label: "Office & supplies", tone: "neutral" },
  software: { label: "Software & subscriptions", tone: "accent" },
  equipment: { label: "Equipment & hardware", tone: "accent" },
  marketing: { label: "Marketing & advertising", tone: "warn" },
  travel: { label: "Travel & transport", tone: "warn" },
  vehicle: { label: "Vehicle & fuel", tone: "warn" },
  housing: { label: "Rent & utilities", tone: "neutral" },
  professional: { label: "Accountancy & legal", tone: "ok" },
  telecom: { label: "Telecom & internet", tone: "neutral" },
  training: { label: "Training & courses", tone: "ok" },
  insurance: { label: "Insurance & bank charges", tone: "neutral" },
  other: { label: "Other", tone: "neutral" },
};

export const COST_CATEGORY_KEYS = Object.keys(COST_CATEGORIES);

export const VAT_RATES = [21, 9, 0];

export const PAYMENT_METHODS = {
  bank: "Bank transfer",
  card: "Card",
  cash: "Cash",
  directdebit: "Direct debit",
};

export function costCategory(key) {
  return COST_CATEGORIES[key] || COST_CATEGORIES.other;
}

export function costNet(cost) {
  return Number(cost.net) || 0;
}

export function costVat(cost) {
  return Number(cost.vat) || 0;
}

export function costTotal(cost) {
  return costNet(cost) + costVat(cost);
}

export function costYear(cost) {
  return String(cost.date || "").slice(0, 4);
}

export function costQuarter(cost) {
  const month = Number(String(cost.date || "").slice(5, 7));
  return month ? Math.ceil(month / 3) : 0;
}

export function vatFor(net, rate) {
  return Math.round(((Number(net) || 0) * (Number(rate) || 0)) / 100 * 100) / 100;
}

export function costYears(costs) {
  const current = String(new Date().getFullYear());
  const years = [...new Set(costs.map(costYear).filter(Boolean))].sort().reverse();
  return years.includes(current) ? years : [current, ...years];
}

export function filterCosts(costs, { year = "all", category = "all", query = "" } = {}) {
  const needle = query.trim().toLowerCase();
  return costs
    .filter((cost) => year === "all" || costYear(cost) === year)
    .filter((cost) => category === "all" || cost.category === category)
    .filter((cost) =>
      !needle ||
      [cost.supplier, cost.description, cost.reference, cost.notes]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    )
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

export function costSummary(costs) {
  return costs.reduce(
    (totals, cost) => {
      totals.count += 1;
      totals.net += costNet(cost);
      totals.vat += costVat(cost);
      totals.total += costTotal(cost);
      if (!cost.receiptId) totals.missingReceipts += 1;
      return totals;
    },
    { count: 0, net: 0, vat: 0, total: 0, missingReceipts: 0 }
  );
}

export function costsByCategory(costs) {
  const rows = COST_CATEGORY_KEYS.map((key) => ({ key, label: COST_CATEGORIES[key].label, count: 0, net: 0, vat: 0, total: 0 }));
  const byKey = new Map(rows.map((row) => [row.key, row]));
  costs.forEach((cost) => {
    const row = byKey.get(COST_CATEGORIES[cost.category] ? cost.category : "other");
    row.count += 1;
    row.net += costNet(cost);
    row.vat += costVat(cost);
    row.total += costTotal(cost);
  });
  return rows.filter((row) => row.count > 0).sort((a, b) => b.total - a.total);
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const round2 = (value) => Math.round(value * 100) / 100;

// Twelve months of one year with the monthly budget repeated on every month, so
// the chart can plot spend and budget on the same axis.
export function monthlyCostSeries(costs, { year, budget = 0 } = {}) {
  const months = MONTH_LABELS.map((label, index) => ({
    key: `${year}-${String(index + 1).padStart(2, "0")}`,
    label,
    net: 0,
    vat: 0,
    total: 0,
    budget: Number(budget) || 0,
  }));
  const byKey = new Map(months.map((month) => [month.key, month]));

  costs.forEach((cost) => {
    const month = byKey.get(String(cost.date || "").slice(0, 7));
    if (!month) return;
    month.net += costNet(cost);
    month.vat += costVat(cost);
    month.total += costTotal(cost);
  });

  return months.map((month) => ({ ...month, net: round2(month.net), vat: round2(month.vat), total: round2(month.total) }));
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// One row per cost, semicolon separated so Excel opens it straight away.
export function costsCsv(costs) {
  const header = ["Date", "Supplier", "Description", "Category", "Net", "VAT", "Total", "Quarter", "Payment", "Reference", "Receipt"];
  const rows = costs.map((cost) => [
    cost.date || "",
    cost.supplier || "",
    cost.description || "",
    costCategory(cost.category).label,
    costNet(cost).toFixed(2),
    costVat(cost).toFixed(2),
    costTotal(cost).toFixed(2),
    `Q${costQuarter(cost)}`,
    PAYMENT_METHODS[cost.paymentMethod] || "",
    cost.reference || "",
    cost.receiptId ? "yes" : "no",
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(";")).join("\n");
}