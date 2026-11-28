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
export function payrollCostSeries(runs, months = 6) {
  return [...runs]
    .reverse()
    .slice(-months)
    .map((run) => ({
      period: run.period,
      label: monthShort(run.period),
      gross: round2(run.gross),
      premiums: round2((run.pensionEmployer || 0) + (run.socialEmployer || 0)),
      total: round2(run.employerCost),
      tax: round2(run.tax),
      net: round2(run.net),
      employeeCount: run.employeeCount || 0,
    }));
}