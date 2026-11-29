// Salary history: one employee's payslip figures month by month, with the change
// against the month before. Holiday allowance payouts are left out, so the trend
// stays a monthly salary trend.
import { round2 } from "@/lib/payroll";

export function historyEmployees(runs) {
  const found = new Map();
  runs.forEach((run) => {
    (run.payslips || []).forEach((slip) => {
      if (!slip.employeeId) return;
      const known = found.get(slip.employeeId);
      if (!known) {
        found.set(slip.employeeId, {
          id: slip.employeeId,
          name: slip.name,
          department: slip.department || "",
          functionTitle: slip.functionTitle || "",
        });
      }
    });
  });
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function salaryHistory(runs, employeeId) {
  const months = [];
  runs.forEach((run) => {
    if (run.type === "holiday_allowance") return;
    (run.payslips || []).forEach((slip) => {
      if (slip.employeeId !== employeeId) return;
      months.push({
        period: run.period,
        status: run.status,
        gross: round2(slip.gross),
        tax: round2(slip.tax),
        pensionEmployee: round2(slip.pensionEmployee),
        pensionEmployer: round2(slip.pensionEmployer),
        net: round2(slip.net),
      });
    });
  });
  months.sort((a, b) => a.period.localeCompare(b.period));

  return months.map((month, index) => {
    const before = months[index - 1];
    return {
      ...month,
      changeGross: before ? round2(month.gross - before.gross) : 0,
      changeTax: before ? round2(month.tax - before.tax) : 0,
      changePension: before ? round2(month.pensionEmployee - before.pensionEmployee) : 0,
      changeNet: before ? round2(month.net - before.net) : 0,
    };
  });
}