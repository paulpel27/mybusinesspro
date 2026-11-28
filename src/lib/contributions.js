// Monthly wage tax, employer social security and pension contributions, read
// from the calculated payroll runs so the dashboard never recalculates payroll.

import { round2 } from "@/lib/accounting";
import { monthShort } from "@/lib/format";

export const CONTRIBUTION_PARTS = [
  { key: "tax", label: "Wage tax", color: "#6d84ee" },
  { key: "social", label: "Social security", color: "#d9a44f" },
  { key: "pension", label: "Pension", color: "#8b6fd6" },
];

export function contributionSeries(runs, months = 6) {
  return [...runs]
    .reverse()
    .slice(-months)
    .map((run) => {
      const tax = round2(run.tax || 0);
      const social = round2(run.socialEmployer || 0);
      const pensionEmployer = round2(run.pensionEmployer || 0);
      const pensionEmployee = round2(run.pensionEmployee || 0);
      const pension = round2(pensionEmployer + pensionEmployee);
      return {
        period: run.period,
        label: monthShort(run.period),
        tax,
        social,
        pension,
        pensionEmployer,
        pensionEmployee,
        total: round2(tax + social + pension),
      };
    });
}

export function contributionTotals(series) {
  return series.reduce(
    (acc, row) => ({
      tax: round2(acc.tax + row.tax),
      social: round2(acc.social + row.social),
      pension: round2(acc.pension + row.pension),
      total: round2(acc.total + row.total),
    }),
    { tax: 0, social: 0, pension: 0, total: 0 }
  );
}