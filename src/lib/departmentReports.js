// Aggregates payroll runs into custom summaries and monthly trends per department.
import { monthShort } from "@/lib/format";
import { round2 } from "@/lib/payroll";

const num = (value) => Number(value) || 0;

export const DEPARTMENT_METRICS = [
  { key: "employerCost", label: "Employer cost" },
  { key: "gross", label: "Gross wages" },
  { key: "net", label: "Net paid" },
  { key: "tax", label: "Payroll tax" },
];

const emptyTotals = () => ({
  gross: 0,
  tax: 0,
  net: 0,
  pensionEmployer: 0,
  socialEmployer: 0,
  premiums: 0,
  employerCost: 0,
  payslips: 0,
});

function accumulate(target, slip) {
  target.gross = round2(target.gross + num(slip.gross));
  target.tax = round2(target.tax + num(slip.tax));
  target.net = round2(target.net + num(slip.net));
  target.pensionEmployer = round2(target.pensionEmployer + num(slip.pensionEmployer));
  target.socialEmployer = round2(target.socialEmployer + num(slip.socialEmployer));
  target.premiums = round2(target.pensionEmployer + target.socialEmployer);
  target.employerCost = round2(target.employerCost + num(slip.employerCost));
  target.payslips += 1;
}

// Every department that ever appeared on a payslip, biggest employer cost first.
export function departmentList(runs) {
  const map = new Map();
  runs.forEach((run) =>
    (run.payslips || []).forEach((slip) => {
      const name = slip.department || "Unassigned";
      const row = map.get(name) || { name, payslips: 0, employerCost: 0, people: new Set() };
      row.payslips += 1;
      row.employerCost = round2(row.employerCost + num(slip.employerCost));
      row.people.add(slip.employeeId || slip.name);
      map.set(name, row);
    })
  );
  return [...map.values()]
    .map((row) => ({ name: row.name, payslips: row.payslips, employerCost: row.employerCost, employees: row.people.size }))
    .sort((a, b) => b.employerCost - a.employerCost || a.name.localeCompare(b.name));
}

export function departmentSummary(runs, year, departments) {
  const selected = new Set(departments);
  const yearRuns = runs.filter((run) => String(run.period || "").startsWith(String(year)));

  const monthMap = new Map();
  const rows = new Map();

  yearRuns.forEach((run) =>
    (run.payslips || []).forEach((slip) => {
      const name = slip.department || "Unassigned";
      if (!selected.has(name)) return;

      const month = monthMap.get(run.period) || { period: run.period, label: monthShort(run.period), byDepartment: {} };
      const monthTotals = month.byDepartment[name] || emptyTotals();
      accumulate(monthTotals, slip);
      month.byDepartment[name] = monthTotals;
      monthMap.set(run.period, month);

      const row = rows.get(name) || { ...emptyTotals(), name, people: new Set() };
      accumulate(row, slip);
      row.people.add(slip.employeeId || slip.name);
      rows.set(name, row);
    })
  );

  const months = [...monthMap.values()].sort((a, b) => a.period.localeCompare(b.period));
  const grand = emptyTotals();
  const people = new Set();

  const list = [...rows.values()]
    .map((row) => {
      const paidMonths = months.filter((month) => month.byDepartment[row.name]);
      grand.gross = round2(grand.gross + row.gross);
      grand.tax = round2(grand.tax + row.tax);
      grand.net = round2(grand.net + row.net);
      grand.pensionEmployer = round2(grand.pensionEmployer + row.pensionEmployer);
      grand.socialEmployer = round2(grand.socialEmployer + row.socialEmployer);
      grand.premiums = round2(grand.premiums + row.premiums);
      grand.employerCost = round2(grand.employerCost + row.employerCost);
      grand.payslips += row.payslips;
      row.people.forEach((person) => people.add(person));
      return {
        name: row.name,
        gross: row.gross,
        tax: row.tax,
        net: row.net,
        pensionEmployer: row.pensionEmployer,
        socialEmployer: row.socialEmployer,
        premiums: row.premiums,
        employerCost: row.employerCost,
        payslips: row.payslips,
        employees: row.people.size,
        months: paidMonths.length,
        averageMonthly: round2(row.employerCost / Math.max(1, paidMonths.length)),
        taxRate: row.gross ? round2((row.tax / row.gross) * 100) : 0,
      };
    })
    .sort((a, b) => b.employerCost - a.employerCost);

  list.forEach((row) => {
    row.share = grand.employerCost ? round2((row.employerCost / grand.employerCost) * 100) : 0;
  });

  return {
    months,
    departments: list,
    totals: {
      ...grand,
      employees: people.size,
      averageMonthly: round2(grand.employerCost / Math.max(1, months.length)),
    },
  };
}