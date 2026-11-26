// Aggregates payroll runs into the numbers behind the payroll report page.
import { monthShort } from "@/lib/format";
import { round2 } from "@/lib/payroll";

const number = (value) => Number(value) || 0;

function add(target, key, value) {
  target[key] = round2(number(target[key]) + number(value));
}

export function payrollYears(runs) {
  const years = new Set(
    runs.map((run) => String(run.period || "").slice(0, 4)).filter(Boolean)
  );
  years.add(String(new Date().getFullYear()));
  return [...years].sort().reverse();
}

export function payrollReport(runs, year) {
  const yearRuns = runs.filter((run) => String(run.period || "").startsWith(String(year)));

  const buckets = new Map();
  yearRuns.forEach((run) => {
    const bucket = buckets.get(run.period) || {
      period: run.period,
      label: monthShort(run.period),
      gross: 0,
      tax: 0,
      net: 0,
      pensionEmployee: 0,
      pensionEmployer: 0,
      social: 0,
      employerCost: 0,
      payslips: 0,
    };
    add(bucket, "gross", run.gross);
    add(bucket, "tax", run.tax);
    add(bucket, "net", run.net);
    add(bucket, "pensionEmployee", run.pensionEmployee);
    add(bucket, "pensionEmployer", run.pensionEmployer);
    add(bucket, "social", run.socialEmployer);
    add(bucket, "employerCost", run.employerCost);
    bucket.payslips += run.employeeCount || (run.payslips || []).length;
    buckets.set(run.period, bucket);
  });

  const months = [...buckets.values()]
    .sort((a, b) => a.period.localeCompare(b.period))
    .map((month) => ({
      ...month,
      premiums: round2(month.pensionEmployer + month.social),
      taxRate: month.gross ? round2((month.tax / month.gross) * 100) : 0,
    }));

  const total = (key) => round2(months.reduce((sum, month) => sum + month[key], 0));
  const totals = {
    gross: total("gross"),
    tax: total("tax"),
    net: total("net"),
    pensionEmployee: total("pensionEmployee"),
    pensionEmployer: total("pensionEmployer"),
    social: total("social"),
    employerCost: total("employerCost"),
    premiums: total("premiums"),
    payslips: months.reduce((sum, month) => sum + month.payslips, 0),
    runs: yearRuns.length,
  };
  totals.taxRate = totals.gross ? round2((totals.tax / totals.gross) * 100) : 0;
  totals.employerLoad = totals.gross ? round2((totals.premiums / totals.gross) * 100) : 0;

  const employeeMap = new Map();
  const departmentMap = new Map();
  yearRuns.forEach((run) =>
    (run.payslips || []).forEach((slip) => {
      const departmentName = slip.department || "Unassigned";
      const id = slip.employeeId || slip.name;
      const employee = employeeMap.get(id) || {
        id,
        name: slip.name,
        department: departmentName,
        gross: 0,
        tax: 0,
        net: 0,
        employerCost: 0,
        payslips: 0,
      };
      add(employee, "gross", slip.gross);
      add(employee, "tax", slip.tax);
      add(employee, "net", slip.net);
      add(employee, "employerCost", slip.employerCost);
      employee.payslips += 1;
      employeeMap.set(id, employee);

      const department = departmentMap.get(departmentName) || {
        name: departmentName,
        gross: 0,
        employerCost: 0,
        payslips: 0,
      };
      add(department, "gross", slip.gross);
      add(department, "employerCost", slip.employerCost);
      department.payslips += 1;
      departmentMap.set(departmentName, department);
    })
  );

  const byEmployee = [...employeeMap.values()]
    .map((row) => ({
      ...row,
      taxRate: row.gross ? round2((row.tax / row.gross) * 100) : 0,
      averageCost: round2(row.employerCost / Math.max(1, row.payslips)),
    }))
    .sort((a, b) => b.employerCost - a.employerCost);

  const byDepartment = [...departmentMap.values()].sort((a, b) => b.employerCost - a.employerCost);

  const taxSplit = [
    { name: "Net pay", value: totals.net },
    { name: "Payroll tax", value: totals.tax },
    { name: "Pension (employee)", value: totals.pensionEmployee },
  ].filter((row) => row.value > 0);

  return { months, totals, byEmployee, byDepartment, taxSplit };
}