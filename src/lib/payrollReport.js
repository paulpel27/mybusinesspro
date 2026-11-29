// Builds the monthly payroll report that the CSV and PDF exports share.
import { round2 } from "@/lib/payroll";
import { formatMonth } from "@/lib/format";

export const PAYROLL_REPORT_COLUMNS = [
  { key: "name", label: "Employee", align: "left", weight: 1.7 },
  { key: "department", label: "Department", align: "left", weight: 1.1 },
  { key: "functionTitle", label: "Function", align: "left", weight: 1.3 },
  { key: "gross", label: "Gross wages", align: "right", weight: 1 },
  { key: "pensionEmployee", label: "Pension employee", align: "right", weight: 1.2 },
  { key: "tax", label: "Payroll tax", align: "right", weight: 1 },
  { key: "net", label: "Net salary", align: "right", weight: 1 },
  { key: "pensionEmployer", label: "Pension employer", align: "right", weight: 1.2 },
  { key: "socialEmployer", label: "Social premiums", align: "right", weight: 1.1 },
  { key: "employerCost", label: "Employer cost", align: "right", weight: 1.1 },
  { key: "holidayAccrual", label: "Holiday accrual", align: "right", weight: 1.1 },
];

const MONEY_KEYS = [
  "gross",
  "pensionEmployee",
  "tax",
  "net",
  "pensionEmployer",
  "socialEmployer",
  "employerCost",
  "holidayAccrual",
];

export function buildPayrollReport(run, employees = [], settings = {}) {
  const byId = new Map(employees.map((employee) => [employee.id, employee]));

  const rows = (run.payslips || []).map((slip) => {
    const employee = byId.get(slip.employeeId) || {};
    const row = {
      employeeId: slip.employeeId,
      name: slip.name || `${employee.firstName || ""} ${employee.lastName || ""}`.trim(),
      department: slip.department || employee.department || "—",
      functionTitle: slip.functionTitle || employee.functionTitle || "—",
      contractType: employee.contractType || "",
    };
    MONEY_KEYS.forEach((key) => {
      row[key] = round2(Number(slip[key]) || 0);
    });
    return row;
  });

  const totals = MONEY_KEYS.reduce(
    (acc, key) => ({ ...acc, [key]: round2(rows.reduce((sum, row) => sum + row[key], 0)) }),
    {}
  );

  return {
    company: settings.companyName || "MyBusinessPro",
    period: run.period,
    periodLabel: formatMonth(run.period),
    payDate: run.payDate,
    status: run.status,
    isHolidayAllowance: run.type === "holiday_allowance",
    employeeCount: rows.length,
    rows,
    totals,
  };
}