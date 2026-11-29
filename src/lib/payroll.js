// Dutch payroll calculation engine: gross to net, employer costs, leave accrual
// and the wage journal. Rates are configurable in Settings.

export const DEFAULT_SETTINGS = {
  companyName: "MyBusinessPro B.V.",
  kvk: "87654321",
  taxNumber: "NL0042.58.901.B01",
  street: "Keizersgracht 241",
  postalCode: "1016 EA",
  city: "Amsterdam",
  country: "Netherlands",
  email: "payroll@mybusinesspro.nl",
  phone: "+31 20 123 4567",
  payFrequency: "monthly",
  payDay: 25,
  holidayAllowanceRate: 8,
  pensionEmployeeRate: 4.5,
  pensionEmployerRate: 6.5,
  pensionFranchiseMonthly: 1600,
  socialPremiumRate: 18.5,
  socialMaxWageMonthly: 6250,
  taxCreditMonthly: 285,
  leaveDaysPerYear: 25,
  hoursPerDay: 8,
  autoInvoiceNumber: true,
  invoiceNumberPrefix: "INV-{year}-",
  taxBrackets: [
    { upTo: 38883, rate: 35.82 },
    { upTo: 78426, rate: 37.56 },
    { upTo: null, rate: 49.5 },
  ],
};

export const LEAVE_TYPES = {
  vacation: "Vacation",
  special: "Special leave",
  parental: "Parental leave",
  sick: "Sick leave",
  unpaid: "Unpaid leave",
};

export const EXPENSE_CATEGORIES = {
  travel: "Travel & mileage",
  meals: "Meals & hospitality",
  office: "Office supplies",
  software: "Software & tools",
  training: "Training & courses",
  other: "Other",
};

export function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function periodRange(period) {
  const [year, month] = period.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export function nextPeriodAfter(period) {
  const [year, month] = period.split("-").map(Number);
  const next = new Date(Date.UTC(year, month, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function isEmployedIn(employee, period) {
  if (employee.status === "inactive") return false;
  const { start, end } = periodRange(period);
  if (employee.contractStart && employee.contractStart > end) return false;
  if (employee.contractEnd && employee.contractEnd < start) return false;
  return true;
}

export function annualTaxFor(taxableAnnual, settings) {
  let tax = 0;
  let lower = 0;
  for (const bracket of settings.taxBrackets || []) {
    const upper = bracket.upTo ?? Infinity;
    if (taxableAnnual > lower) {
      const slice = Math.min(taxableAnnual, upper) - lower;
      if (slice > 0) tax += slice * (bracket.rate / 100);
    }
    lower = upper;
    if (taxableAnnual <= upper) break;
  }
  return tax;
}

export function calcPayslip(employee, settings, options = {}) {
  const gross = round2(options.grossOverride ?? employee.grossMonthly ?? 0);
  const pensionBase = round2(Math.max(0, gross - (settings.pensionFranchiseMonthly || 0)));
  const pensionEmployee = round2(pensionBase * ((settings.pensionEmployeeRate || 0) / 100));
  const pensionEmployer = round2(pensionBase * ((settings.pensionEmployerRate || 0) / 100));
  const taxableMonthly = Math.max(0, round2(gross - pensionEmployee));
  const annualTax = annualTaxFor(taxableMonthly * 12, settings);
  const tax = Math.max(0, round2(annualTax / 12 - (settings.taxCreditMonthly || 0)));
  const socialBase = Math.min(gross, settings.socialMaxWageMonthly || gross);
  const socialEmployer = round2(socialBase * ((settings.socialPremiumRate || 0) / 100));
  const net = round2(gross - pensionEmployee - tax);
  const employerCost = round2(gross + pensionEmployer + socialEmployer);
  const holidayAccrual = round2(gross * ((settings.holidayAllowanceRate || 0) / 100));

  const lines = [
    { code: "1000", description: "Gross salary", amount: gross },
    { code: "4100", description: "Pension premium (employee)", amount: -pensionEmployee },
    { code: "4200", description: "Payroll tax & national insurance", amount: -tax },
  ];

  return {
    gross,
    pensionBase,
    pensionEmployee,
    pensionEmployer,
    taxableMonthly,
    tax,
    net,
    socialEmployer,
    employerCost,
    holidayAccrual,
    lines,
  };
}

export const RUN_STATUS_LABELS = {
  draft: "Draft",
  pending: "Pending approval",
  finalized: "Finalized",
  paid: "Paid",
};

export function isRunLocked(run) {
  return run?.status === "finalized" || run?.status === "paid";
}

export function buildRun({ period, employees, settings, type = "regular", id }) {
  const included = employees.filter((employee) => isEmployedIn(employee, period));
  const payslips = included.map((employee) => {
    const holidayPayout =
      type === "holiday_allowance"
        ? round2((employee.grossMonthly || 0) * 12 * ((settings.holidayAllowanceRate || 0) / 100))
        : undefined;
    const calc = calcPayslip(employee, settings, holidayPayout ? { grossOverride: holidayPayout } : {});
    return {
      employeeId: employee.id,
      name: `${employee.firstName} ${employee.lastName}`.trim(),
      functionTitle: employee.functionTitle || "",
      department: employee.department || "",
      hoursPerWeek: employee.hoursPerWeek || 0,
      ...calc,
    };
  });

  const totals = payslips.reduce(
    (acc, slip) => ({
      gross: round2(acc.gross + slip.gross),
      tax: round2(acc.tax + slip.tax),
      net: round2(acc.net + slip.net),
      pensionEmployee: round2(acc.pensionEmployee + slip.pensionEmployee),
      pensionEmployer: round2(acc.pensionEmployer + slip.pensionEmployer),
      socialEmployer: round2(acc.socialEmployer + slip.socialEmployer),
      employerCost: round2(acc.employerCost + slip.employerCost),
      holidayAccrual: round2(acc.holidayAccrual + slip.holidayAccrual),
    }),
    { gross: 0, tax: 0, net: 0, pensionEmployee: 0, pensionEmployer: 0, socialEmployer: 0, employerCost: 0, holidayAccrual: 0 }
  );

  const [year, month] = period.split("-");
  const payDay = String(Math.min(Number(settings.payDay) || 25, 28)).padStart(2, "0");

  return {
    id: id || `run-${period}${type === "holiday_allowance" ? "-va" : ""}`,
    period,
    type,
    status: "draft",
    payDate: `${year}-${month}-${payDay}`,
    employeeCount: payslips.length,
    payslips,
    ...totals,
  };
}

export function runChecks(run, employees, settings) {
  const checks = [];
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail });
  const byId = new Map(employees.map((employee) => [employee.id, employee]));
  const included = new Set(run.payslips.map((slip) => slip.employeeId));

  const expected = employees.filter((employee) => isEmployedIn(employee, run.period));
  const missing = expected.filter((employee) => !included.has(employee.id));
  add(
    "coverage",
    "All active employees included",
    missing.length ? "warn" : "ok",
    missing.length ? `${missing.length} employee(s) missing from this run` : `${run.payslips.length} payslips generated`
  );

  const noIban = run.payslips.filter((slip) => !byId.get(slip.employeeId)?.iban);
  add("iban", "Bank account for every payment", noIban.length ? "error" : "ok", noIban.length ? `${noIban.length} payslip(s) without IBAN` : "All IBANs present");

  const noBsn = run.payslips.filter((slip) => !byId.get(slip.employeeId)?.bsn);
  add("bsn", "Citizen service number known", noBsn.length ? "warn" : "ok", noBsn.length ? `${noBsn.length} payslip(s) without BSN` : "Complete for payroll tax filing");

  const { start, end } = periodRange(run.period);
  const expiring = expected.filter((employee) => employee.contractEnd && employee.contractEnd >= start && employee.contractEnd <= end);
  add("contract", "Contracts valid in this period", expiring.length ? "warn" : "ok", expiring.length ? `${expiring.length} contract(s) ending this month` : "No contracts expiring");

  const negative = run.payslips.filter((slip) => slip.net < 0);
  add("net", "No negative net pay", negative.length ? "error" : "ok", negative.length ? `${negative.length} payslip(s) below zero` : "All net amounts positive");

  const belowFranchise = run.payslips.filter((slip) => slip.pensionBase === 0);
  add(
    "pension",
    "Pension base above franchise",
    belowFranchise.length ? "warn" : "ok",
    belowFranchise.length ? `${belowFranchise.length} employee(s) below the pension franchise` : "Pension accrual calculated"
  );

  const duplicates = run.payslips.length - new Set(run.payslips.map((slip) => slip.employeeId)).size;
  add("duplicates", "No duplicate payslips", duplicates ? "error" : "ok", duplicates ? `${duplicates} duplicate(s) found` : "Each employee appears once");

  const netSum = round2(run.payslips.reduce((sum, slip) => sum + slip.net + slip.tax + slip.pensionEmployee, 0));
  add(
    "reconcile",
    "Run totals reconcile",
    Math.abs(netSum - run.gross) < 0.05 ? "ok" : "error",
    Math.abs(netSum - run.gross) < 0.05 ? "Gross equals net plus deductions" : "Gross does not match deductions"
  );

  add(
    "rates",
    "Statutory rates configured",
    settings.pensionEmployeeRate >= 0 && settings.socialPremiumRate > 0 && settings.taxCreditMonthly >= 0 ? "ok" : "error",
    `Pension ${settings.pensionEmployeeRate}% · social ${settings.socialPremiumRate}% · credit ${settings.taxCreditMonthly}`
  );

  return checks;
}

export function buildJournalForRun(run, settings) {
  const pensionTotal = round2(run.pensionEmployee + run.pensionEmployer);
  const lines = [
    { account: "4000", accountName: "Wages & salaries", debit: run.gross, credit: 0 },
    { account: "4010", accountName: "Employer pension premium", debit: run.pensionEmployer, credit: 0 },
    { account: "4020", accountName: "Employer social premiums", debit: run.socialEmployer, credit: 0 },
    { account: "1600", accountName: "Net wages payable", debit: 0, credit: run.net },
    { account: "1700", accountName: "Payroll tax payable", debit: 0, credit: run.tax },
    { account: "1710", accountName: "Pension payable", debit: 0, credit: pensionTotal },
    { account: "1720", accountName: "Social premiums payable", debit: 0, credit: run.socialEmployer },
  ].filter((line) => round2(line.debit) > 0 || round2(line.credit) > 0);

  const debit = round2(lines.reduce((sum, line) => sum + line.debit, 0));
  const credit = round2(lines.reduce((sum, line) => sum + line.credit, 0));

  return {
    id: `journal-${run.id}`,
    date: run.payDate,
    period: run.period,
    source: "payroll",
    reference: `Payroll ${run.period}${run.type === "holiday_allowance" ? " holiday allowance" : ""}`,
    description: `${run.employeeCount} payslips · ${settings.companyName}`,
    lines,
    debit,
    credit,
    status: "posted",
  };
}

export function buildExpenseJournal(claim, employee, settings) {
  const amount = round2(claim.amount || 0);
  const vat = round2(claim.vat || 0);
  const lines = [
    { account: "4500", accountName: "Travel & other expenses", debit: round2(amount - vat), credit: 0 },
    { account: "1510", accountName: "VAT receivable", debit: vat, credit: 0 },
    { account: "1100", accountName: "Bank", debit: 0, credit: amount },
  ].filter((line) => round2(line.debit) > 0 || round2(line.credit) > 0);

  return {
    id: `journal-expense-${claim.id}`,
    date: claim.date,
    period: String(claim.date || "").slice(0, 7),
    source: "expense",
    reference: `Expense ${employee?.firstName || ""} ${employee?.lastName || ""}`.trim(),
    description: claim.description,
    lines,
    debit: round2(lines.reduce((sum, line) => sum + line.debit, 0)),
    credit: round2(lines.reduce((sum, line) => sum + line.credit, 0)),
    status: "posted",
  };
}

export function leaveEntitlementHours(employee, settings) {
  const days = Number(settings.leaveDaysPerYear) || 25;
  const hoursPerDay = Number(settings.hoursPerDay) || 8;
  const fulltime = 40;
  const factor = Math.min(1, (Number(employee.hoursPerWeek) || fulltime) / fulltime);
  return round2(days * hoursPerDay * factor);
}

export function deductsBalance(type) {
  return type === "vacation" || type === "special";
}

export function leaveBalance(employee, requests, settings, year) {
  const entitlement = leaveEntitlementHours(employee, settings);
  const used = requests
    .filter(
      (request) =>
        request.employeeId === employee.id &&
        request.status === "approved" &&
        deductsBalance(request.type) &&
        String(request.startDate || "").startsWith(String(year))
    )
    .reduce((sum, request) => sum + (Number(request.hours) || 0), 0);
  return {
    entitlement,
    used: round2(used),
    remaining: round2(entitlement - used),
    percent: entitlement ? Math.min(100, Math.round((used / entitlement) * 100)) : 0,
  };
}