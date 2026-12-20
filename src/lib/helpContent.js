// Content for the Help screen: what each module does, how records are stored and
// the terms this software is offered under.
import {
  ArrowLeftRight,
  BarChart3,
  Book,
  BookOpen,
  Boxes,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Clock,
  FileText,
  FolderKanban,
  Handshake,
  HeartPulse,
  History,
  Landmark,
  LayoutDashboard,
  Library,
  LineChart,
  ListChecks,
  Package,
  Percent,
  PieChart,
  Receipt,
  ReceiptText,
  Repeat,
  Scale,
  Settings as SettingsIcon,
  Target,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from "lucide-react";

export const QUICK_START = [
  { title: "Set up your company", text: "Enter company details, payroll rates and tax brackets in Settings." },
  { title: "Add your team", text: "Create an employee per person with salary, contract dates and department." },
  { title: "Run payroll", text: "Create a monthly run, check the payslips and finalize it." },
  { title: "Invoice and book", text: "Send sales invoices; the ledger, VAT return and reports follow automatically." },
  { title: "Follow your customers", text: "Add contacts and deals in CRM, and log the follow-up that comes next." },
  { title: "Track stock and projects", text: "Keep articles, purchase orders, project tasks and logged hours in the same workspace." },
  { title: "Book your costs", text: "Log supplier costs with their category and VAT, and attach the receipt photo for your tax file." },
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
      "Filter the list by pending, approved or rejected",
    ],
  },
  {
    to: "/calendar",
    title: "Team calendar",
    icon: CalendarRange,
    points: [
      "Month view of leave and sickness for the whole team, with the Dutch public holidays marked",
      "Plan per day and select a day to see who is off",
    ],
  },
  {
    to: "/absences",
    title: "Sickness & absence",
    icon: HeartPulse,
    points: [
      "Cases with first day, expected end date and percentage",
      "Report a recovery or extend a case",
      "Poortwachter milestones show the next obligation for every open case",
    ],
  },
  {
    to: "/absences/report",
    title: "Absence reporting",
    icon: BarChart3,
    points: [
      "Absence rate per month and per department for the selected year",
      "Sick days, cases and the Bradford factor per employee",
    ],
  },
  {
    to: "/payroll",
    title: "Payroll runs",
    icon: Wallet,
    points: [
      "Monthly gross-to-net runs with payroll tax, pension and social premiums",
      "Checks before finalizing: IBAN, citizen number, contracts and reconciliation",
      "Submit or finalize several runs at once, and run holiday allowance",
      "Every payslip opens as a PDF preview, ready to download or print; Export report saves all payslips in one file",
      "Filter the run history by month range and by status: draft, pending, finalized or paid",
    ],
  },
  {
    to: "/payroll/dashboard",
    title: "Payroll dashboard",
    icon: LineChart,
    points: [
      "Payroll cost, wage tax and pension month by month for the whole year",
      "Year totals for payroll cost, wage tax, pension and the average per month",
      "Pick departments to see where the money goes; every chart follows your selection",
    ],
  },
  {
    to: "/payroll/reports",
    title: "Payroll reports",
    icon: BarChart3,
    points: [
      "Monthly salary cost, tax split and cost per department, per year",
      "Payroll per employee, highest employer cost first",
      "Wage tax and social security declaration per month as a CSV for the tax authorities",
    ],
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
    to: "/payroll/history",
    title: "Salary history",
    icon: History,
    points: [
      "Every monthly payment for one employee, gross to net",
      "The change in gross pay, payroll tax and pension against the month before",
      "Pick a month range to zoom in on a period",
    ],
  },
  {
    to: "/expenses",
    title: "Expenses",
    icon: ReceiptText,
    points: ["Claims with category, amount and VAT", "Submit, approve and reimburse; reimbursed claims reach the ledger", "Filter by status"],
  },
  {
    to: "/costs",
    title: "Business costs",
    icon: Receipt,
    points: [
      "Supplier costs with date, category, net amount and VAT",
      "A photo of the receipt attached to each cost, kept in this browser with the record",
      "Filter by year and category, see the deductible VAT and export a CSV for your accountant",
      "Monthly trend against the budget you set, with the months you overspent marked",
    ],
  },
  {
    to: "/sales",
    title: "Sales dashboard",
    icon: TrendingUp,
    points: [
      "What is still to be invoiced, which invoices are open and how quickly customers pay",
      "Accepted quotations that still need an invoice, and contracts that are due",
    ],
  },
  {
    to: "/sales/quotations",
    title: "Quotations",
    icon: ClipboardList,
    points: [
      "Build a quotation from your sales items and send it to the customer",
      "Record the answer: accepting a quotation creates its invoice automatically",
      "Status filters for draft, sent, accepted, rejected and invoiced",
    ],
  },
  {
    to: "/sales/invoices",
    title: "Sales invoices",
    icon: Receipt,
    points: [
      "Draft, open and paid invoices, with credit notes and payment reminders",
      "Select several invoices to mark them paid or delete them in one go",
      "Status filters for draft, open, overdue and paid",
      "Import an existing invoice register from a CSV file",
    ],
  },
  {
    to: "/sales/contracts",
    title: "Contracts",
    icon: Repeat,
    points: ["Recurring invoices per customer", "Preparing a run creates a draft invoice you can review and send"],
  },
  {
    to: "/sales/items",
    title: "Sales items",
    icon: Package,
    points: ["The catalogue behind your invoices and contracts: price, VAT code and revenue account", "Invoice lines fill themselves in from an item"],
  },
  {
    to: "/sales/reports",
    title: "Sales reports",
    icon: PieChart,
    points: [
      "Invoiced revenue per contact and per item, credit notes deducted",
      "Quotation funnel: how many quotations become invoices",
      "Full year or a single quarter, with CSV export",
    ],
  },
  {
    to: "/crm",
    title: "CRM overview",
    icon: Handshake,
    points: [
      "Contacts, customers, open deals, pipeline value and the weighted forecast in one view",
      "Pipeline per stage: lead, qualified, proposal and negotiation, with the value in each stage",
      "Follow-ups due in the next two weeks, with a Done button per follow-up",
      "Deals expected to close this year, and the won/lost ratio on closed deals",
    ],
  },
  {
    to: "/crm/contacts",
    title: "CRM contacts",
    icon: Users,
    points: [
      "Customers, prospects and partners with the person you speak to, address, email, phone and website",
      "Relationship owner per contact, plus free notes for agreements and history",
      "Open deals and their value per contact; search on name, person, email, city or owner and filter on type",
      "The Deal button starts a new opportunity for that contact; deleting a contact keeps its deals and follow-ups",
    ],
  },
  {
    to: "/crm/deals",
    title: "Deal pipeline",
    icon: Target,
    points: [
      "One column per open stage; a stage carries its own probability, adjustable per deal",
      "Advance moves a deal to the next stage, and the last stage closes it as won",
      "Forecast is the deal value times the probability; win rate is won against all closed deals",
      "Filter on owner, and review won and lost deals with their close date and reason lost",
    ],
  },
  {
    to: "/crm/activities",
    title: "CRM follow-ups",
    icon: CalendarClock,
    points: [
      "Calls, emails, meetings, to-do's and notes, each tied to a contact and optionally to a deal",
      "Due date per follow-up; overdue ones are marked red and counted on the overview",
      "Filter on open, overdue, done or all, and tick a follow-up off or reopen it",
    ],
  },
  {
    to: "/inventory",
    title: "Stock overview",
    icon: Boxes,
    points: [
      "Articles, stock value at purchase price, low-stock articles and the value still on order",
      "Reorder list: every article at or below its reorder level, the tightest first",
      "Open purchase orders and the six most recent stock movements",
      "Record a movement from here without leaving the overview",
    ],
  },
  {
    to: "/inventory/items",
    title: "Articles",
    icon: Package,
    points: [
      "Article code, name, category, unit, location, purchase and sales price",
      "Stock on hand, reorder level and reorder quantity per article, with the stock value per line",
      "Supplier link so a reorder knows who to order from; search and a low-stock-only filter",
      "Stock changes are recorded as movements; deleting an article keeps its movement history",
    ],
  },
  {
    to: "/inventory/movements",
    title: "Stock movements",
    icon: ArrowLeftRight,
    points: [
      "Receipts add stock, issues take it out and an adjustment writes off or corrects a level",
      "Quantity, unit cost, reference and note per movement, so every level can be explained",
      "Totals for units received, issued and adjusted, plus the value of the movements",
      "Filter on movement type and on article; a correction is posted as a new movement",
    ],
  },
  {
    to: "/inventory/suppliers",
    title: "Suppliers",
    icon: Truck,
    points: [
      "Supplier with contact person, email, phone, city and category",
      "Lead time and payment term, used when ordering; how many articles each supplier delivers",
      "Status active or inactive, so an old supplier stays in the history without being ordered from",
    ],
  },
  {
    to: "/inventory/purchase-orders",
    title: "Purchase orders",
    icon: ClipboardList,
    points: [
      "Order lines per article with quantity and unit price, plus a VAT rate and the net, VAT and total",
      "Status draft, sent, received or cancelled; filter the list per status",
      "Receive writes a stock receipt for every open line, raises the stock level and sets the order to received",
      "The value still on order is the net total of the draft and sent orders",
    ],
  },
  {
    to: "/projects",
    title: "Projects",
    icon: FolderKanban,
    points: [
      "Project code, client, manager, start and end date, budget and hourly rate",
      "Progress follows the tasks; budget used is the logged hours times the hourly rate",
      "Open a project for its own task list, the budget bar and every logged hour",
      "Filter the list on planning, active, on hold, completed or cancelled",
    ],
  },
  {
    to: "/projects/tasks",
    title: "Task board",
    icon: ListChecks,
    points: [
      "Four columns: to do, in progress, review and done, sorted on priority within each column",
      "Overdue tasks are marked red and counted above the board",
      "Drag a card to another column to change its status; filter the board on a single project",
      "Estimated hours per task, with the assignee and due date on the card",
    ],
  },
  {
    to: "/accounting",
    title: "Business monitor",
    icon: Landmark,
    points: [
      "Revenue, result, cash position, VAT due and invoice aging",
      "Revenue and result per month, with outstanding receivables and payables",
      "Double-entry journal with an RGS-style chart of accounts",
    ],
  },
  {
    to: "/accounting/accounts",
    title: "Chart of accounts",
    icon: Library,
    points: [
      "The ledger accounts you book on, with the balance to date",
      "Create the standard RGS-style scheme in one go",
      "Import a chart of accounts from CSV",
    ],
  },
  {
    to: "/accounting/entries",
    title: "Journal entries",
    icon: Book,
    points: [
      "Every posting in the ledger, newest first; open an entry to see its lines",
      "Enter net amounts and the VAT line is split off automatically",
      "Filter by journal and by date range",
      "Post or remove the wage journal of a payroll run",
    ],
  },
  {
    to: "/accounting/invoices",
    title: "Purchase invoices",
    icon: FileText,
    points: [
      "Supplier invoices booked to creditors with their VAT",
      "Marking one paid books the bank payment",
      "Status filters for open, overdue and paid, plus a date range, and payables aging per bucket",
      "Import purchase invoices, journal entries and a chart of accounts from CSV",
    ],
  },
  {
    to: "/accounting/outstanding",
    title: "Outstanding items",
    icon: Clock,
    points: [
      "Debtors and creditors per contact, receivable minus payable",
      "Age analysis in 30, 60 and 90 days",
      "Filter by invoice date; open documents are listed oldest due date first",
    ],
  },
  {
    to: "/accounting/vat",
    title: "VAT return",
    icon: Percent,
    points: ["Quarterly return with 21%, 9%, 0%, reverse charge and EU services", "Output and input VAT per box, with a year and quarter switch"],
  },
  {
    to: "/accounting/reports",
    title: "Financial reports",
    icon: Scale,
    points: ["Trial balance, profit & loss and balance sheet per period", "Figures come straight from the journal; switch year and period"],
  },
  {
    to: "/journals",
    title: "Wage journal",
    icon: BookOpen,
    points: [
      "Every approved payroll run and reimbursement posted to the general ledger",
      "Wages, payroll tax, pension and social premiums split per account",
    ],
  },
  {
    to: "/reports",
    title: "Reports",
    icon: BarChart3,
    points: [
      "Employer cost build-up per run",
      "Latest run split, headcount by department and expenses by category",
      "Payroll and HR insight for the year",
    ],
  },
  {
    to: "/settings",
    title: "Settings",
    icon: SettingsIcon,
    points: [
      "Company details, logo and invoice numbering",
      "Payroll rates and annual tax brackets",
      "Access code that opens the app, plus the live encryption status",
      "Encrypted backup export and import, and a demo data reset",
    ],
  },
];

export const FILTER_NOTES = [
  "Every list that covers a period has a from/to picker above it: set a start, an end, or both. Clear empties both and shows everything again.",
  "Journal entries, purchase invoices and outstanding items filter on the invoice date. Payroll runs and salary history filter on the payroll month.",
  "Status chips sit next to the period picker: draft, open, overdue and paid on invoices; draft, pending, finalized and paid on payroll runs; the journal on ledger entries; pending, approved and rejected on leave and expenses.",
  "The reporting screens use a year, quarter or month switch instead: VAT return, financial reports, sales reports, payroll reports, department summaries and the payroll dashboard.",
  "A filter only changes the list or chart in front of you. Nothing is deleted, recalculated or booked differently, and clearing the filter brings the full list back.",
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
  "CRM contacts, deals and follow-ups, stock articles, movements, suppliers, purchase orders, projects, tasks and logged hours sit in that same local database and travel with the encrypted backup.",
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