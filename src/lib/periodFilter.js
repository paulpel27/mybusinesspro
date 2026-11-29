// One range check for both dates ("2026-11-02") and payroll periods
// ("2026-11"). ISO strings compare correctly as long as both ends use the
// same granularity, which the pickers guarantee. Empty ends mean unbounded.

export function inPeriodRange(value, from, to) {
  if (!from && !to) return true;
  const text = String(value || "");
  if (!text) return false;
  if (from && text < from) return false;
  if (to && text > to) return false;
  return true;
}