// Home dashboard summaries: cash flow, cash on hand and monthly payroll cost.
import { BANK_ACCOUNT, CASH_ACCOUNT, accountMovements, findAccount, netBalance, round2 } from "@/lib/accounting";
import { monthShort } from "@/lib/format";

const CASH_ACCOUNTS = [BANK_ACCOUNT, CASH_ACCOUNT];

export function cashOnHand(accounts, entries, today) {
  const movement = accountMovements(entries, null, today);
  return round2(
    CASH_ACCOUNTS.reduce((sum, code) => sum + netBalance(findAccount(accounts, code), movement.get(code)), 0)
  );
}

// Money in and out of the bank and cash accounts per month, oldest first.
export function cashFlowSeries(entries, today, months = 6) {
  const [year, month] = String(today).split("-").map(Number);
  const series = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - offset, 1));
    series.push({
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
      label: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(date),
      inflow: 0,
      outflow: 0,
      net: 0,
    });
  }

  const byMonth = new Map(series.map((row) => [row.key, row]));
  entries.forEach((entry) => {
    const row = byMonth.get(String(entry.date || "").slice(0, 7));
    if (!row) return;
    (entry.lines || []).forEach((line) => {
      if (!CASH_ACCOUNTS.includes(line.account)) return;
      row.inflow = round2(row.inflow + (Number(line.debit) || 0));
      row.outflow = round2(row.outflow + (Number(line.credit) || 0));
    });
  });

  series.forEach((row) => {
    row.net = round2(row.inflow - row.outflow);
  });
  return series;
}

// Employer cost and net salary per payroll run, split into gross wages and employer premiums.
// A filter of "department:<name>" or "category:<contractType>" sums only the matching payslips;
// "all" (or no filter) uses the run totals.
export function payrollSeriesFor(runs, employees, filter = "all", months = 6) {
  const ordered = [...runs].reverse().slice(-months);
  const separator = typeof filter === "string" ? filter.indexOf(":") : -1;

  const rows = ordered.map((run) => {
    if (separator < 0) {
      return {
        period: run.period,
        label: monthShort(run.period),
        gross: round2(run.gross),
        premiums: round2((run.pensionEmployer || 0) + (run.socialEmployer || 0)),
        total: round2(run.employerCost),
        tax: round2(run.tax),
        net: round2(run.net),
        employeeCount: run.employeeCount || 0,
      };
    }

    const dimension = filter.slice(0, separator);
    const value = filter.slice(separator + 1);
    const contractById = new Map((employees || []).map((employee) => [employee.id, employee.contractType || ""]));
    const slips = (run.payslips || []).filter((slip) =>
      dimension === "department"
        ? (slip.department || "") === value
        : (contractById.get(slip.employeeId) || "") === value
    );

    const sums = slips.reduce(
      (acc, slip) => ({
        gross: acc.gross + (Number(slip.gross) || 0),
        premiums: acc.premiums + (Number(slip.pensionEmployer) || 0) + (Number(slip.socialEmployer) || 0),
        total: acc.total + (Number(slip.employerCost) || 0),
        tax: acc.tax + (Number(slip.tax) || 0),
        net: acc.net + (Number(slip.net) || 0),
      }),
      { gross: 0, premiums: 0, total: 0, tax: 0, net: 0 }
    );

    return {
      period: run.period,
      label: monthShort(run.period),
      gross: round2(sums.gross),
      premiums: round2(sums.premiums),
      total: round2(sums.total),
      tax: round2(sums.tax),
      net: round2(sums.net),
      employeeCount: slips.length,
    };
  });

  return rows.some((row) => row.employeeCount > 0) ? rows : [];
}

export function payrollCostSeries(runs, months = 6) {
  return payrollSeriesFor(runs, [], "all", months);
}