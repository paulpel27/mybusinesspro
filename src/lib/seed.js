import { DEFAULT_SETTINGS, buildJournalForRun, buildRun } from "@/lib/payroll";
import {
  CHART_OF_ACCOUNTS,
  buildInvoiceEntries,
  buildPayrollEntry,
  entryTotals,
  expandVatLines,
} from "@/lib/accounting";
import { getAll, put, STORES } from "@/lib/db";
import { nextInvoiceNumberFor } from "@/lib/invoiceNumbering";
import {
  COSTS,
  CRM_ACTIVITIES,
  CRM_CONTACTS,
  CRM_DEALS,
  INVENTORY_ITEMS,
  INVENTORY_MOVEMENTS,
  PROJECTS,
  PROJECT_TASKS,
  PROJECT_TIME_ENTRIES,
  PURCHASE_ORDERS,
  SUPPLIERS,
  topUpNewModules,
} from "@/lib/seedModules";

const EMPLOYEES = [
  {
    id: "emp-1",
    firstName: "Sanne",
    lastName: "de Vries",
    initials: "SV",
    birthDate: "1989-04-12",
    email: "sanne.devries@mybusinesspro.nl",
    phone: "+31 6 12 44 87 21",
    street: "Weteringschans 88",
    postalCode: "1017 XR",
    city: "Amsterdam",
    bsn: "128774391",
    iban: "NL02ABNA0123456789",
    taxTable: "wit",
    taxCredit: true,
    functionTitle: "HR Manager",
    department: "People",
    costCenter: "CC-100",
    manager: "Directie",
    cao: "CAO Metalektro",
    contractType: "permanent",
    contractStart: "2021-03-01",
    contractEnd: "",
    hoursPerWeek: 40,
    grossMonthly: 5200,
    status: "active",
    startDate: "2021-03-01",
  },
  {
    id: "emp-2",
    firstName: "Jeroen",
    lastName: "Bakker",
    initials: "JB",
    birthDate: "1986-11-02",
    email: "jeroen.bakker@mybusinesspro.nl",
    phone: "+31 6 22 19 03 55",
    street: "Vaillantlaan 12",
    postalCode: "2526 HJ",
    city: "Den Haag",
    bsn: "204918337",
    iban: "NL18RABO0987654321",
    taxTable: "wit",
    taxCredit: true,
    functionTitle: "Senior Developer",
    department: "Engineering",
    costCenter: "CC-200",
    manager: "Sanne de Vries",
    cao: "CAO Metalektro",
    contractType: "permanent",
    contractStart: "2019-09-16",
    contractEnd: "",
    hoursPerWeek: 40,
    grossMonthly: 6400,
    status: "active",
    startDate: "2019-09-16",
  },
  {
    id: "emp-3",
    firstName: "Amara",
    lastName: "Okafor",
    initials: "AO",
    birthDate: "1994-07-23",
    email: "amara.okafor@mybusinesspro.nl",
    phone: "+31 6 38 77 12 90",
    street: "Nieuwe Binnenweg 240",
    postalCode: "3021 GK",
    city: "Rotterdam",
    bsn: "311874902",
    iban: "NL44INGB0004567890",
    taxTable: "wit",
    taxCredit: true,
    functionTitle: "Product Designer",
    department: "Engineering",
    costCenter: "CC-200",
    manager: "Jeroen Bakker",
    cao: "CAO Metalektro",
    contractType: "permanent",
    contractStart: "2022-01-10",
    contractEnd: "",
    hoursPerWeek: 36,
    grossMonthly: 4850,
    status: "active",
    startDate: "2022-01-10",
  },
  {
    id: "emp-4",
    firstName: "Milan",
    lastName: "Kuipers",
    initials: "MK",
    birthDate: "1991-02-08",
    email: "milan.kuipers@mybusinesspro.nl",
    phone: "+31 6 51 20 44 18",
    street: "Stratumsedijk 34",
    postalCode: "5611 NB",
    city: "Eindhoven",
    bsn: "145690238",
    iban: "NL07SNSB0112233445",
    taxTable: "wit",
    taxCredit: true,
    functionTitle: "Account Manager",
    department: "Sales",
    costCenter: "CC-300",
    manager: "Sanne de Vries",
    cao: "CAO Metalektro",
    contractType: "permanent",
    contractStart: "2020-06-01",
    contractEnd: "",
    hoursPerWeek: 40,
    grossMonthly: 4300,
    status: "active",
    startDate: "2020-06-01",
  },
  {
    id: "emp-5",
    firstName: "Lisa",
    lastName: "van den Berg",
    initials: "LB",
    birthDate: "1997-09-30",
    email: "lisa.vandenberg@mybusinesspro.nl",
    phone: "+31 6 47 88 20 61",
    street: "Oudegracht 155",
    postalCode: "3511 AL",
    city: "Utrecht",
    bsn: "277413608",
    iban: "NL63TRIO0338877991",
    taxTable: "wit",
    taxCredit: true,
    functionTitle: "Payroll Specialist",
    department: "Finance",
    costCenter: "CC-400",
    manager: "Sanne de Vries",
    cao: "CAO Metalektro",
    contractType: "temporary",
    contractStart: "2024-02-01",
    contractEnd: "2027-01-31",
    hoursPerWeek: 32,
    grossMonthly: 3750,
    status: "active",
    startDate: "2024-02-01",
  },
  {
    id: "emp-6",
    firstName: "Tom",
    lastName: "Willems",
    initials: "TW",
    birthDate: "2000-12-15",
    email: "tom.willems@mybusinesspro.nl",
    phone: "+31 6 30 55 91 04",
    street: "Gedempte Zuiderdiep 9",
    postalCode: "9711 HB",
    city: "Groningen",
    bsn: "388120947",
    iban: "NL25BUNQ0223344556",
    taxTable: "wit",
    taxCredit: true,
    functionTitle: "Support Engineer",
    department: "Engineering",
    costCenter: "CC-200",
    manager: "Jeroen Bakker",
    cao: "CAO Metalektro",
    contractType: "flexible",
    contractStart: "2025-05-12",
    contractEnd: "",
    hoursPerWeek: 24,
    grossMonthly: 2450,
    status: "active",
    startDate: "2025-05-12",
  },
];

const LEAVE = [
  { id: "leave-1", employeeId: "emp-3", type: "vacation", startDate: "2026-12-21", endDate: "2027-01-02", hours: 72, status: "pending", reason: "Christmas break", createdAt: "2026-11-21T14:03:00Z" },
  { id: "leave-2", employeeId: "emp-4", type: "special", startDate: "2026-11-27", endDate: "2026-11-27", hours: 8, status: "pending", reason: "Family wedding", createdAt: "2026-11-23T09:20:00Z" },
  { id: "leave-3", employeeId: "emp-6", type: "vacation", startDate: "2026-10-12", endDate: "2026-10-16", hours: 24, status: "approved", reason: "Autumn holiday", createdAt: "2026-09-28T10:11:00Z", decidedAt: "2026-09-29T08:00:00Z" },
  { id: "leave-4", employeeId: "emp-1", type: "vacation", startDate: "2026-08-03", endDate: "2026-08-14", hours: 80, status: "approved", reason: "Summer holiday", createdAt: "2026-06-14T12:00:00Z", decidedAt: "2026-06-15T08:30:00Z" },
  { id: "leave-5", employeeId: "emp-2", type: "sick", startDate: "2026-09-07", endDate: "2026-09-09", hours: 24, status: "approved", reason: "Flu", createdAt: "2026-09-07T07:45:00Z", decidedAt: "2026-09-07T08:15:00Z" },
  { id: "leave-6", employeeId: "emp-5", type: "vacation", startDate: "2026-05-04", endDate: "2026-05-08", hours: 32, status: "approved", reason: "City trip", createdAt: "2026-04-02T09:00:00Z", decidedAt: "2026-04-03T09:00:00Z" },
  { id: "leave-7", employeeId: "emp-3", type: "vacation", startDate: "2026-07-20", endDate: "2026-07-31", hours: 72, status: "approved", reason: "Summer holiday", createdAt: "2026-06-01T09:00:00Z", decidedAt: "2026-06-02T09:00:00Z" },
];

const EXPENSES = [
  { id: "exp-1", employeeId: "emp-2", date: "2026-11-18", category: "travel", description: "Client visit Rotterdam — 128 km", amount: 29.44, vat: 0, status: "submitted", createdAt: "2026-11-19T08:40:00Z" },
  { id: "exp-2", employeeId: "emp-4", date: "2026-11-14", category: "meals", description: "Lunch with prospect", amount: 68.5, vat: 5.94, status: "submitted", createdAt: "2026-11-14T18:12:00Z" },
  { id: "exp-3", employeeId: "emp-1", date: "2026-11-05", category: "training", description: "Payroll law refresher course", amount: 395, vat: 82.95, status: "approved", createdAt: "2026-11-06T07:55:00Z", decidedAt: "2026-11-07T09:00:00Z" },
  { id: "exp-4", employeeId: "emp-3", date: "2026-10-28", category: "software", description: "Figma annual seat", amount: 144, vat: 24.99, status: "reimbursed", createdAt: "2026-10-28T15:20:00Z", decidedAt: "2026-10-30T10:00:00Z" },
  { id: "exp-5", employeeId: "emp-6", date: "2026-10-19", category: "office", description: "Headset for support desk", amount: 89.95, vat: 15.61, status: "reimbursed", createdAt: "2026-10-19T11:05:00Z", decidedAt: "2026-10-21T09:30:00Z" },
];

const ABSENCES = [
  { id: "abs-1", employeeId: "emp-2", type: "sick", firstDay: "2026-11-09", expectedEnd: "2026-12-04", lastDay: "", percentage: 100, cause: "Burnout symptoms", notes: "Referred to the occupational health service.", createdAt: "2026-11-09T07:30:00Z" },
  { id: "abs-2", employeeId: "emp-6", type: "accident", firstDay: "2026-10-05", expectedEnd: "2026-10-16", lastDay: "2026-10-14", percentage: 100, cause: "Cycling accident", notes: "", createdAt: "2026-10-05T08:10:00Z", recoveredAt: "2026-10-14T09:00:00Z" },
  { id: "abs-3", employeeId: "emp-5", type: "sick", firstDay: "2026-06-08", expectedEnd: "2026-06-12", lastDay: "2026-06-11", percentage: 100, cause: "Flu", notes: "", createdAt: "2026-06-08T07:50:00Z", recoveredAt: "2026-06-11T08:00:00Z" },
  { id: "abs-4", employeeId: "emp-3", type: "sick", firstDay: "2026-02-16", expectedEnd: "2026-02-20", lastDay: "2026-02-19", percentage: 50, cause: "Migraine", notes: "Returned part-time before full recovery.", createdAt: "2026-02-16T09:00:00Z", recoveredAt: "2026-02-19T16:00:00Z" },
  { id: "abs-5", employeeId: "emp-4", type: "care", firstDay: "2026-09-21", expectedEnd: "2026-09-23", lastDay: "2026-09-23", percentage: 100, cause: "Caring for an ill child", notes: "", createdAt: "2026-09-21T08:00:00Z", recoveredAt: "2026-09-23T18:00:00Z" },
];

const ACTIVITY = [
  { id: "act-0", at: "2026-11-09T07:30:00Z", kind: "absence", text: "Sickness reported for Jeroen Bakker" },
  { id: "act-1", at: "2026-11-24T09:12:00Z", kind: "payroll", text: "Payroll run for November 2026 calculated" },
  { id: "act-2", at: "2026-11-23T09:20:00Z", kind: "leave", text: "Milan Kuipers requested 1 day of special leave" },
  { id: "act-3", at: "2026-11-21T14:03:00Z", kind: "leave", text: "Amara Okafor requested vacation until 2 January" },
  { id: "act-4", at: "2026-11-19T08:40:00Z", kind: "expense", text: "Jeroen Bakker submitted a travel claim" },
  { id: "act-5", at: "2026-10-23T16:20:00Z", kind: "payroll", text: "October 2026 payroll marked as paid" },
  { id: "act-6", at: "2026-10-20T11:05:00Z", kind: "journal", text: "Wage journal for October 2026 posted" },
];

const SALES_ITEMS = [
  {
    id: "itm-1",
    code: "PAY-01",
    name: "Payroll outsourcing",
    description: "Monthly payroll processing per client",
    unit: "month",
    price: 11500,
    vatCode: "21",
    accountCode: "3000",
    vatCategory: "standard",
    priceHistory: [{ date: "2026-01-01", price: 11500 }],
  },
  {
    id: "itm-2",
    code: "ADV-01",
    name: "HR advisory",
    description: "Consultancy per hour",
    unit: "hour",
    price: 145,
    vatCode: "21",
    accountCode: "3000",
    vatCategory: "standard",
    priceHistory: [{ date: "2026-01-01", price: 145 }],
  },
  {
    id: "itm-3",
    code: "PAY-02",
    name: "Payroll run",
    description: "Single payroll run per employee batch",
    unit: "piece",
    price: 85,
    vatCode: "21",
    accountCode: "3000",
    vatCategory: "standard",
    priceHistory: [{ date: "2026-01-01", price: 85 }],
  },
  {
    id: "itm-4",
    code: "TRN-01",
    name: "Onboarding workshop",
    description: "Full-day workshop on location",
    unit: "day",
    price: 1250,
    vatCode: "21",
    accountCode: "3000",
    vatCategory: "standard",
    priceHistory: [{ date: "2026-01-01", price: 1250 }],
  },
];

const QUOTATIONS = [
  {
    id: "quo-1",
    number: "Q-2026-007",
    contactName: "Kade Holding B.V.",
    description: "Payroll outsourcing September",
    date: "2026-08-20",
    validUntil: "2026-09-20",
    status: "invoiced",
    invoiceId: "inv-1",
    notes: "",
    lines: [{ itemId: "itm-1", description: "Payroll outsourcing September", quantity: 1, price: 6400, vatCode: "21", accountCode: "3000" }],
  },
  {
    id: "quo-2",
    number: "Q-2026-009",
    contactName: "Northwind Retail",
    description: "Payroll outsourcing Q4",
    date: "2026-10-02",
    validUntil: "2026-11-02",
    status: "accepted",
    notes: "Accepted by email",
    lines: [{ itemId: "itm-1", description: "Payroll outsourcing November", quantity: 1, price: 11500, vatCode: "21", accountCode: "3000" }],
  },
  {
    id: "quo-3",
    number: "Q-2026-010",
    contactName: "Bouwgroep Van Dam",
    description: "HR advisory Q4",
    date: "2026-11-05",
    validUntil: "2026-12-05",
    status: "rejected",
    notes: "Chose another provider",
    lines: [{ itemId: "itm-2", description: "HR advisory", quantity: 16, price: 145, vatCode: "21", accountCode: "3000" }],
  },
  {
    id: "quo-4",
    number: "Q-2026-011",
    contactName: "Meridian Group",
    description: "Advisory and workshop",
    date: "2026-11-18",
    validUntil: "2026-12-18",
    status: "sent",
    notes: "",
    lines: [
      { itemId: "itm-2", description: "HR advisory", quantity: 24, price: 145, vatCode: "21", accountCode: "3000" },
      { itemId: "itm-4", description: "Onboarding workshop", quantity: 1, price: 1250, vatCode: "21", accountCode: "3000" },
    ],
  },
  {
    id: "quo-5",
    number: "Q-2026-012",
    contactName: "Atelier Zuid",
    description: "Onboarding workshop",
    date: "2026-11-24",
    validUntil: "2026-12-24",
    status: "draft",
    notes: "",
    lines: [{ itemId: "itm-4", description: "Onboarding workshop", quantity: 1, price: 1250, vatCode: "21", accountCode: "3000" }],
  },
];

const CONTRACTS = [
  {
    id: "con-1",
    customerName: "Kade Holding B.V.",
    description: "Payroll outsourcing retainer",
    frequency: "monthly",
    startDate: "2026-01-01",
    nextRunDate: "2026-12-01",
    lastRunDate: "2026-11-01",
    paymentTermDays: 23,
    active: true,
    lines: [{ itemId: "itm-1", description: "Payroll outsourcing", quantity: 1, price: 11500, vatCode: "21", accountCode: "3000" }],
  },
  {
    id: "con-2",
    customerName: "Meridian Group",
    description: "Advisory retainer",
    frequency: "quarterly",
    startDate: "2026-07-01",
    nextRunDate: "2026-11-15",
    lastRunDate: "2026-08-15",
    paymentTermDays: 30,
    active: true,
    lines: [{ itemId: "itm-2", description: "HR advisory", quantity: 10, price: 145, vatCode: "21", accountCode: "3000" }],
  },
  {
    id: "con-3",
    customerName: "Northwind Retail",
    description: "Payroll runs per batch",
    frequency: "monthly",
    startDate: "2026-05-01",
    nextRunDate: "2026-12-01",
    lastRunDate: "2026-11-01",
    paymentTermDays: 14,
    active: true,
    lines: [{ itemId: "itm-3", description: "Payroll run", quantity: 6, price: 85, vatCode: "21", accountCode: "3000" }],
  },
];

const BILLING_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August"];

const RECURRING_INVOICES = BILLING_MONTHS.map((month, index) => {
  const mm = String(index + 1).padStart(2, "0");
  return {
    id: `inv-r${mm}`,
    type: "sales",
    number: `INV-2026-${String(index + 1).padStart(3, "0")}`,
    contactName: "Kade Holding B.V.",
    description: `Payroll outsourcing ${month}`,
    date: `2026-${mm}-05`,
    dueDate: `2026-${mm}-28`,
    netAmount: 11500,
    itemId: "itm-1",
    vatCode: "21",
    accountCode: "3000",
    status: "paid",
    paidDate: `2026-${mm}-24`,
  };
});

const INVOICES = [
  ...RECURRING_INVOICES,
  {
    id: "inv-1",
    type: "sales",
    number: "INV-2026-010",
    contactName: "Kade Holding B.V.",
    description: "Payroll outsourcing September",
    date: "2026-09-10",
    dueDate: "2026-10-10",
    netAmount: 6400,
    itemId: "itm-1",
    vatCode: "21",
    accountCode: "3000",
    status: "paid",
    paidDate: "2026-10-08",
  },
  {
    id: "inv-2",
    type: "sales",
    number: "INV-2026-016",
    contactName: "Meridian Group",
    description: "HR advisory Q3",
    date: "2026-10-20",
    dueDate: "2026-11-19",
    netAmount: 8500,
    itemId: "itm-2",
    vatCode: "21",
    accountCode: "3000",
    status: "open",
    paidDate: "",
  },
  {
    id: "inv-3",
    type: "sales",
    number: "INV-2026-014",
    contactName: "Northwind Retail",
    description: "Consultancy October",
    date: "2026-10-05",
    dueDate: "2026-11-04",
    netAmount: 12000,
    itemId: "itm-2",
    vatCode: "21",
    accountCode: "3000",
    status: "open",
    paidDate: "",
  },
  {
    id: "inv-4",
    type: "purchase",
    number: "PUR-2026-041",
    contactName: "Accountancy Van Dijk",
    description: "Accountancy fees Q3",
    date: "2026-09-28",
    dueDate: "2026-10-28",
    netAmount: 1450,
    vatCode: "21",
    accountCode: "4600",
    status: "paid",
    paidDate: "2026-10-27",
  },
  {
    id: "inv-5",
    type: "purchase",
    number: "PUR-2026-047",
    contactName: "Cloudbase Hosting",
    description: "Cloud hosting November",
    date: "2026-11-02",
    dueDate: "2026-12-02",
    netAmount: 480,
    vatCode: "21",
    accountCode: "4600",
    status: "open",
    paidDate: "",
  },
  {
    id: "inv-6",
    type: "purchase",
    number: "PUR-2026-044",
    contactName: "Kantoorartikelen Jansen",
    description: "Office supplies",
    date: "2026-10-15",
    dueDate: "2026-11-14",
    netAmount: 320,
    vatCode: "21",
    accountCode: "4600",
    status: "open",
    paidDate: "",
  },
  {
    id: "inv-7",
    type: "sales",
    number: "INV-2026-017",
    contactName: "Atelier Zuid",
    description: "Onboarding workshop",
    date: "2026-11-24",
    dueDate: "2026-12-08",
    paymentTermDays: 14,
    status: "draft",
    quoteId: "quo-5",
    notes: "Draft, waiting for the workshop date to be confirmed.",
    lines: [{ itemId: "itm-4", description: "Onboarding workshop", quantity: 1, price: 1250, vatCode: "21", accountCode: "3000" }],
  },
];

const LEDGER_EXTRA = [
  {
    id: "led-1",
    date: "2026-01-05",
    journal: "memorial",
    reference: "Opening balance",
    description: "Share capital paid in",
    lines: [
      { account: "1100", description: "Bank", debit: 75000, credit: 0 },
      { account: "2000", description: "Share capital", debit: 0, credit: 75000 },
    ],
  },
  {
    id: "led-2",
    date: "2026-02-01",
    journal: "memorial",
    reference: "Rent Q1",
    description: "Office rent January to March",
    lines: [
      { account: "4700", description: "Office rent Q1", debit: 3600, credit: 0, vatCode: "21" },
      { account: "1100", description: "Bank", debit: 0, credit: 4356 },
    ],
  },
  {
    id: "led-3",
    date: "2026-11-25",
    journal: "bank",
    reference: "Bank charges",
    description: "Bank charges November",
    lines: [
      { account: "5000", description: "Bank charges", debit: 24, credit: 0 },
      { account: "1100", description: "Bank", debit: 0, credit: 24 },
    ],
  },
];

function buildLedgerSeed(journals) {
  const ledgerAccounts = CHART_OF_ACCOUNTS.map((account) => ({ ...account, id: `acc-${account.code}`, active: true }));
  const ledgerInvoices = INVOICES.map((invoice) => ({ ...invoice }));
  const ledgerEntries = [
    ...LEDGER_EXTRA.map((entry) => {
      const lines = expandVatLines(entry.lines);
      return { ...entry, lines, status: "posted", sourceType: "manual", ...entryTotals(lines) };
    }),
    ...journals.slice(0, 2).map(buildPayrollEntry),
    ...ledgerInvoices.flatMap(buildInvoiceEntries),
  ];
  return { ledgerAccounts, ledgerEntries, ledgerInvoices };
}

export function buildSeed() {
  const settings = { ...DEFAULT_SETTINGS, id: "company" };
  settings.invoiceNumberNext = nextInvoiceNumberFor(settings, INVOICES).sequence;
  const employees = EMPLOYEES.map((employee) => ({ ...employee }));

  const months = ["2026-08", "2026-09", "2026-10", "2026-11"];
  const payrollRuns = months.map((period, index) => {
    const run = buildRun({ period, employees, settings });
    if (index < months.length - 1) {
      return {
        ...run,
        status: index === months.length - 2 ? "finalized" : "paid",
        finalizedAt: `${period}-20T10:00:00Z`,
        paidAt: index === months.length - 2 ? null : `${run.payDate}T16:00:00Z`,
      };
    }
    return { ...run, createdAt: "2026-11-24T09:12:00Z" };
  });

  const journals = payrollRuns
    .filter((run) => run.status === "finalized" || run.status === "paid")
    .map((run) => buildJournalForRun(run, settings));

  return {
    employees,
    payrollRuns,
    leaveRequests: LEAVE.map((row) => ({ ...row })),
    expenses: EXPENSES.map((row) => ({ ...row })),
    absences: ABSENCES.map((row) => ({ ...row })),
    journals,
    ...buildLedgerSeed(journals),
    salesItems: SALES_ITEMS.map((row) => ({ ...row })),
    quotations: QUOTATIONS.map((row) => ({ ...row })),
    contracts: CONTRACTS.map((row) => ({ ...row })),
    crmContacts: CRM_CONTACTS.map((row) => ({ ...row })),
    crmDeals: CRM_DEALS.map((row) => ({ ...row })),
    crmActivities: CRM_ACTIVITIES.map((row) => ({ ...row })),
    suppliers: SUPPLIERS.map((row) => ({ ...row })),
    inventoryItems: INVENTORY_ITEMS.map((row) => ({ ...row })),
    inventoryMovements: INVENTORY_MOVEMENTS.map((row) => ({ ...row })),
    purchaseOrders: PURCHASE_ORDERS.map((row) => ({ ...row })),
    costs: COSTS.map((row) => ({ ...row })),
    projects: PROJECTS.map((row) => ({ ...row })),
    projectTasks: PROJECT_TASKS.map((row) => ({ ...row })),
    projectTimeEntries: PROJECT_TIME_ENTRIES.map((row) => ({ ...row })),
    activity: ACTIVITY.map((row) => ({ ...row })),
    settings,
  };
}

// Adds the absence demo cases to a workspace that was seeded before the module existed.
async function topUpAbsences() {
  const [absenceRows, employeeRows] = await Promise.all([getAll("absences"), getAll("employees")]);
  if (absenceRows.length > 0) return;
  if (!employeeRows.some((employee) => employee.id === "emp-1")) return;
  for (const row of ABSENCES) {
    await put("absences", { ...row });
  }
}

// Adds the chart of accounts and demo bookkeeping to a workspace seeded before accounting existed.
async function topUpAccounting() {
  const [accountRows, entryRows, invoiceRows, journalRows] = await Promise.all([
    getAll("ledgerAccounts"),
    getAll("ledgerEntries"),
    getAll("ledgerInvoices"),
    getAll("journals"),
  ]);

  if (accountRows.length === 0) {
    for (const account of CHART_OF_ACCOUNTS) {
      await put("ledgerAccounts", { ...account, id: `acc-${account.code}`, active: true });
    }
  }
  if (entryRows.length > 0 || invoiceRows.length > 0) return;

  for (const entry of LEDGER_EXTRA) {
    const lines = expandVatLines(entry.lines);
    await put("ledgerEntries", { ...entry, lines, status: "posted", sourceType: "manual", ...entryTotals(lines) });
  }
  const sorted = journalRows.slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  for (const journal of sorted.slice(0, 2)) {
    await put("ledgerEntries", buildPayrollEntry(journal));
  }
  for (const invoice of INVOICES) {
    await put("ledgerInvoices", { ...invoice });
    for (const entry of buildInvoiceEntries(invoice)) {
      await put("ledgerEntries", entry);
    }
  }
}

// Adds sales items, quotations and contracts to a workspace seeded before the sales module existed.
async function topUpSales() {
  const [itemRows, quoteRows, contractRows] = await Promise.all([getAll("salesItems"), getAll("quotations"), getAll("contracts")]);
  if (itemRows.length === 0) {
    for (const row of SALES_ITEMS) await put("salesItems", { ...row });
  }
  if (quoteRows.length === 0) {
    for (const row of QUOTATIONS) await put("quotations", { ...row });
  }
  if (contractRows.length === 0) {
    for (const row of CONTRACTS) await put("contracts", { ...row });
  }
}

// Moves payroll runs from the old calculated/approved statuses onto the draft/pending/finalized workflow.
async function upgradePayrollStatuses() {
  const runs = await getAll("payrollRuns");
  for (const run of runs) {
    const next = run.status === "calculated" ? "draft" : run.status === "approved" ? "finalized" : null;
    if (!next) continue;
    const patch = { ...run, status: next };
    if (next === "finalized" && !patch.finalizedAt) patch.finalizedAt = run.approvedAt || null;
    await put("payrollRuns", patch);
  }
}

export async function ensureSeeded() {
  const existing = await getAll("settings");
  if (existing && existing.length > 0) {
    await upgradePayrollStatuses();
    await topUpAbsences();
    await topUpAccounting();
    await topUpSales();
    await topUpNewModules();
    return false;
  }
  const seed = buildSeed();
  await Promise.all(
    STORES.map(async (store) => {
      if (store === "settings") {
        await put("settings", seed.settings);
        return;
      }
      const rows = seed[store] || [];
      for (const row of rows) {
        await put(store, row);
      }
    })
  );
  return true;
}