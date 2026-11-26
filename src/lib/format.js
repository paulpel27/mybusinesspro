const eur0 = new Intl.NumberFormat("nl-NL", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const eur2 = new Intl.NumberFormat("nl-NL", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

export function formatEUR(value, decimals = 0) {
  const n = Number(value) || 0;
  return decimals ? eur2.format(n) : eur0.format(n);
}

export function formatNumber(value, decimals = 0) {
  return new Intl.NumberFormat("nl-NL", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(Number(value) || 0);
}

export function formatPercent(value, decimals = 1) {
  return `${formatNumber(value, decimals)}%`;
}

export function formatDate(iso, style = "medium") {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const opts =
    style === "short"
      ? { day: "2-digit", month: "short", timeZone: "UTC" }
      : { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" };
  return new Intl.DateTimeFormat("en-GB", opts).format(d);
}

export function formatMonth(period) {
  if (!period) return "—";
  const [year, month] = period.split("-");
  const d = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

export function monthShort(period) {
  if (!period) return "";
  const [year, month] = period.split("-");
  const d = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(d);
}

export function initialsOf(employee) {
  if (!employee) return "?";
  const a = (employee.firstName || "").trim().charAt(0);
  const b = (employee.lastName || "").trim().charAt(0);
  return `${a}${b}`.toUpperCase() || "?";
}

export function fullName(employee) {
  if (!employee) return "Unknown";
  return `${employee.firstName || ""} ${employee.lastName || ""}`.trim();
}

export function daysBetween(start, end) {
  if (!start || !end) return 0;
  const a = new Date(start);
  const b = new Date(end);
  const diff = Math.round((b - a) / 86400000);
  return diff >= 0 ? diff + 1 : 0;
}