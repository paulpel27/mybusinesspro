// Content for the Help screen: what each module does, how records are stored and
// the terms this software is offered under.
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarRange,
  HeartPulse,
  Landmark,
  LayoutDashboard,
  Percent,
  ReceiptText,
  Scale,
  Settings as SettingsIcon,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

export const QUICK_START = [
  { title: "Set up your company", text: "Enter company details, payroll rates and tax brackets in Settings." },
  { title: "Add your team", text: "Create an employee per person with salary, contract dates and department." },
  { title: "Run payroll", text: "Create a monthly run, check the payslips and finalize it." },
  { title: "Invoice and book", text: "Send sales invoices; the ledger, VAT return and reports follow automatically." },
];

export const HELP_MODULES = [
  {
    to: "/",
    title: "Dashboard",
    icon: LayoutDashboard,
    points: [
      "Cash flow, outstanding invoices and monthly payroll cost charts",
      "Headcount, gross monthly wage, employer cost and open approvals",
      "Latest payroll run with its payslips, plus recent activity",
    ],
  },
  {
    to: "/employees",
    title: "Employees",
    icon: Users,
    points: [
      "Contract dates, gross salary, department, IBAN and citizen number per person",
      "Leave balance, absence history and payslips per employee",
      "Deactivate someone without deleting their history",
      "Select several people to change status or department, or delete them at once",
      "Import a whole team from a CSV file, with a template and a preview first",
    ],
  },
  {
    to: "/leave",
    title: "Leave",
    icon: CalendarDays,
    points: [
      "Vacation, special, parental, sick and unpaid requests",
      "Approve or reject; approving deducts hours from the vacation balance",
      "Yearly entitlement per employee, based on contract hours",
    ],
  },
  {
    to: "/calendar",
    title: "Team calendar",
    icon: CalendarRange,
    points: ["Month view of leave and sickness for the whole team", "Select a day to see who is off"],
  },
  {
    to: "/absences",
    title: "Sickness & absence",
    icon: HeartPulse,
    points: ["Cases with first day, expected end date and percentage", "Report a recovery or extend a case"],
  },
  {
    to: "/payroll",
    title: "Payroll",
    icon: Wallet,
    points: [
      "Monthly gross-to-net runs with payroll tax, pension and social premiums",
      "Checks before finalizing: IBAN, citizen number, contracts and reconciliation",
      "Submit or finalize several runs at once, and run holiday allowance",
      "Every payslip opens as a PDF preview, ready to download or print; Export report saves all payslips in one file",
      "Payroll reports export the wage tax and social security declaration per month as a CSV for the tax authorities",
    ],
  },
  {
    to: "/payroll/reports",
    title: "Payroll reports",
    icon: BarChart3,
    points: ["Monthly salary cost, tax split and cost per department", "Trends per period and per employee"],
  },
  {
    to: "/payroll/departments",
    title: "Department summaries",
    icon: Building2,
    points: [
      "Pick any combination of departments for a custom cost summary",
      "Employer cost, gross, net, tax and premiums per group, with each group's share",
      "Monthly trend lines per department, plus a month-by-month table and year switch",
    ],
  },
  {
    to: "/expenses",
    title: "Expenses",
    icon: ReceiptText,
    points: ["Claims with category, amount and VAT", "Submit, approve and reimburse; reimbursed claims reach the ledger"],
  },
  {
    to: "/sales",
    title: "Sales",
    icon: TrendingUp,
    points: [
      "Quotations that become invoices once accepted",
      "Invoices with draft, open and paid status, credit notes and payment reminders",
      "Select invoices to mark several paid or delete them in one go",
      "Recurring contracts and a sales item catalogue with VAT categories",
      "Import an existing invoice register from a CSV file",
    ],
  },
  {
    to: "/accounting",
    title: "Business monitor",
    icon: Landmark,
    points: [
      "Revenue, result, cash position, VAT due and invoice aging",
      "Double-entry journal with an RGS-style chart of accounts",
      "Purchase invoices, payments and outstanding items",
      "Import purchase invoices, journal entries and a chart of accounts from CSV",
    ],
  },
  {
    to: "/accounting/vat",
    title: "VAT return",
    icon: Percent,
    points: ["Quarterly return with 21%, 9%, 0%, reverse charge and EU services", "Output and input VAT per box"],
  },
  {
    to: "/accounting/reports",
    title: "Financial reports",
    icon: Scale,
    points: ["Trial balance, profit & loss and balance sheet per period", "Figures come straight from the journal"],
  },
  {
    to: "/journals",
    title: "Wage journal",
    icon: BookOpen,
    points: ["Every payroll run and reimbursement posted to the general ledger", "Wages, payroll tax, pension and social premiums split per account"],
  },
  {
    to: "/reports",
    title: "Reports",
    icon: BarChart3,
    points: ["Employer cost build-up per run", "Payroll and HR insight for the year"],
  },
  {
    to: "/settings",
    title: "Settings",
    icon: SettingsIcon,
    points: [
      "Company details, payroll rates and annual tax brackets",
      "Access code that opens the app at startup",
      "Encrypted backup export and import, plus a demo data reset",
    ],
  },
];

export const IMPORT_NOTES = [
  "Every list that can grow has an Import CSV button next to its New button: employees, sales invoices, purchase invoices, journal entries and the chart of accounts.",
  "Pick a file, review the preview, then confirm. Nothing is written until you press Import, and rows with problems are left out instead of stopping the rest.",
  "Headers do not have to match exactly: case, spaces and punctuation are ignored, and any wording that mentions the field is recognised (E-mailadres, Telefoonnummer, Bruto maandsalaris, Salaris per maand, Job title …), in English or Dutch. The preview lists which columns were recognised and which were left out. Comma, semicolon and tab separated files are all read.",
  "Amounts may use a comma or a dot as decimal separator (4.250,50 and 4250.50 both read as 4250.50). Dates may be written as 2026-11-02, 02-11-2026 or 02/11/2026.",
  "Download template writes a CSV with the exact columns and one example row, so you can fill it in and import it back.",
  "Rows that already exist are skipped, so importing the same file twice does not create doubles. Every import is written to this browser and shown in the activity list.",
];

export const IMPORT_TABLES = [
  {
    title: "Employees",
    to: "/employees",
    columns:
      "First name, Last name (or one Name column), Job title, Department, Email, Phone, Date of birth, Street, Postal code, City, BSN, IBAN, Tax table, Contract type, Contract start, Contract end, Hours per week, Gross monthly salary, Status, CAO, Cost center, Reports to",
    notes:
      "Only first and last name are required. Missing contract hours default to 40 and a missing salary to 0. Someone whose email or full name is already in the team is skipped.",
  },
  {
    title: "Sales invoices",
    to: "/sales/invoices",
    columns:
      "Invoice number, Contact, Invoice date, Payment term, Due date, Description, Quantity, Price, VAT code, Account, Status",
    notes:
      "One row is one invoice line; rows with the same invoice number become one invoice. Without a number one is generated. Status open or paid books the invoice to the ledger with its VAT; a missing status imports as open, and a payment term of 30 days is assumed.",
  },
  {
    title: "Purchase invoices",
    to: "/accounting/invoices",
    columns: "The same columns as sales invoices",
    notes:
      "Booked to creditors with their VAT. Use the invoice number of the supplier so a second import of the same register is skipped.",
  },
  {
    title: "Journal entries",
    to: "/accounting/entries",
    columns: "Date, Journal, Reference, Description, Account, Debit, Credit, VAT code",
    notes:
      "Rows that share a reference become one entry. Enter net amounts: the VAT line is added from the VAT code, so the entry stays balanced. An entry must balance and use accounts from your chart. A reference and date that are already booked are skipped.",
  },
  {
    title: "Chart of accounts",
    to: "/accounting/accounts",
    columns: "Code, Name, Type, VAT code",
    notes:
      "Codes are 3 to 5 digits and the type is assets, liabilities, equity, revenue or expenses (activa, passiva, eigen vermogen, omzet, kosten also work). Codes that already exist are skipped.",
  },
];

export const DATA_NOTES = [
  "Every record lives in this browser, in its own local database (IndexedDB), encrypted on disk. There is no account and no server: nothing is uploaded.",
  "Changes are written to the database the moment you make them, so there is no separate save step for records.",
  "Clearing site data, using another browser or switching devices removes the records. Export a backup from Settings first.",
  "Import a backup to restore a workspace, or reset the workspace to the demo data.",
  "Install the app on your home screen. After one visit it opens and works without an internet connection.",
  "Until you pick a background the app follows the setting of your device.",
];

export const WORKSPACE_NOTES = [
  "The moon or sun button in the top bar (and in the sidebar) switches the background between the white and the black workspace. Your choice is remembered on this device.",
  "The + button at the bottom right of every screen opens the quick-create menu: a new expense, a new sales invoice or a register absence, wherever you are.",
  "Everything you change is saved immediately; the Exit button first waits for anything still being written.",
  "Exit then locks the workspace and closes the app window where the device allows it. Enter your access code to open the workspace again.",
];

export const SECURITY_NOTES = [
  "On every start MyBusinessPro asks for your access code before anything else opens. The first time, the code is MyBusinessPro.",
  "The local database is encrypted with AES-256 (GCM). Its key is locked with your access code, so the records on disk cannot be read without it.",
  "Settings → Data encryption shows the live status: the cipher, how the key is protected and how many records are stored encrypted. It warns you while the built-in default code is still in use.",
  "Change the code in Settings → Access code: enter the current code, then the new one twice. The same data key is re-locked with the new code, so your records stay readable. The new code applies from the next start of the app.",
  "Exported backups are encrypted with AES-256 using the access code that was active when you exported them. Restoring asks for that same code.",
  "There is no way to recover a forgotten code. Without it the app cannot be opened and encrypted backups cannot be restored, so write the code down in a safe place.",
  "Backups exported before encryption was added are still plain files and import directly.",
  "The access code locks this app on this device. Keep a screen lock on your phone or computer as well.",
];

export const LEGAL_PARAGRAPHS = [
  "This software is provided “as is”, without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose and non-infringement.",
  "Peltagsoftware accepts no legal responsibility or liability for any damage, direct or indirect, including consequential damage, loss of data, loss of profit or business interruption, arising from the use of this software or from the inability to use it.",
  "You use this software entirely at your own risk. Payroll, tax, VAT and financial results must be checked against the laws and regulations that apply to you. The software is a tool and does not replace advice from an accountant, tax adviser or payroll professional.",
  "Records are stored only in the browser on your own device. Peltagsoftware is not liable for records lost through clearing site data, device failure, reinstallation or the absence of a backup. Export a backup from Settings regularly.",
];