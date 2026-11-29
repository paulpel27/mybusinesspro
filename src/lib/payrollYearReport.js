// A whole year of payroll cost, wage tax and pension per month, optionally
// narrowed to a set of departments. Reads the calculated payroll runs so the
// dashboard never recalculates payroll itself.

import { monthShort } from "@/lib/format";
import { round2 } from "@/lib/payroll";

const MONTHS = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

const num = (value) => Number(value) || 0;

const emptyMonth = (period) => ({
  period,
  label: monthShort(period),
  gross: 0,
  tax: 0,
  net: 0,
  pensionEmployer: 0,
  pensionEmployee: 0,
  pension: 0,
  social: 0,
  employerCost: 0,
  payslips: 0,
});

export function yearPayrollOverview(runs, year, departments = []) {
  const selected = departments.length ? new Set(departments) : null;
  const months = MONTHS.map((month) => emptyMonth(`${year}-${month}`));
  const byPeriod = new Map(months.map((row) => [row.period, row]));
  const people = new Set();

  runs
    .filter((run) => String(run.period || "").startsWith(String(year)))
    .forEach((run) => {
      const month = byPeriod.get(run.period);
      if (!month) return;

      (run.payslips || []).forEach((slip) => {
        const department = slip.department || "Unassigned";
        if (selected && !selected.has(department)) return;

        month.gross = round2(month.gross + num(slip.gross));
        month.tax = round2(month.tax + num(slip.tax));
        month.net = round2(month.net + num(slip.net));
        month.pensionEmployer = round2(month.pensionEmployer + num(slip.pensionEmployer));
        month.pensionEmployee = round2(month.pensionEmployee + num(slip.pensionEmployee));
        month.social = round2(month.social + num(slip.socialEmployer));
        month.employerCost = round2(month.employerCost + num(slip.employerCost));
        month.payslips += 1;
        people.add(slip.employeeId || slip.name);
      });
    });

  months.forEach((month) => {
    month.pension = round2(month.pensionEmployer + month.pensionEmployee);
  });

  const totals = months.reduce(
    (acc, month) => ({
      gross: round2(acc.gross + month.gross),
      tax: round2(acc.tax + month.tax),
      net: round2(acc.net + month.net),
      pensionEmployer: round2(acc.pensionEmployer + month.pensionEmployer),
      pensionEmployee: round2(acc.pensionEmployee + month.pensionEmployee),
      pension: round2(acc.pension + month.pension),
      social: round2(acc.social + month.social),
      employerCost: round2(acc.employerCost + month.employerCost),
      payslips: acc.payslips + month.payslips,
      months: acc.months + (month.payslips ? 1 : 0),
    }),
    {
      gross: 0,
      tax: 0,
      net: 0,
      pensionEmployer: 0,
      pensionEmployee: 0,
      pension: 0,
      social: 0,
      employerCost: 0,
      payslips: 0,
      months: 0,
    }
  );

  return {
    months,
    totals: {
      ...totals,
      employees: people.size,
      averageMonthly: round2(totals.employerCost / Math.max(1, totals.months)),
    },
  };
}