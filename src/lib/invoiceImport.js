// Turns an invoice CSV export into invoice records. One row is one invoice line;
// rows that share an invoice number are collected into a single invoice.
import { headerFields, parseCsvTable, parseDate, parseNumber } from "@/lib/csv";
import { nextInvoiceNumber, normalizeVatCode, round2, todayIso } from "@/lib/accounting";
import { paymentDueDate } from "@/lib/sales";
import { formatEUR } from "@/lib/format";

export const INVOICE_CSV_HEADER =
  "Invoice number;Contact;Invoice date;Payment term;Due date;Description;Quantity;Price;VAT code;Account;Status";

const EXAMPLE_ROWS = [
  "INV-2026-101;Kade Holding B.V.;2026-11-02;30;;Consultancy October;1;2500;21;3000;open",
  "INV-2026-101;Kade Holding B.V.;2026-11-02;30;;Project kick-off;1;450;21;3000;open",
  "INV-2026-102;Northwind BV;2026-11-08;30;;Software licence;2;199;21;3100;draft",
].join("\n");

const COLUMNS = {
  invoicenumber: "number",
  number: "number",
  factuurnummer: "number",
  invoice: "number",
  contact: "contact",
  customer: "contact",
  client: "contact",
  klant: "contact",
  relatie: "contact",
  supplier: "contact",
  leverancier: "contact",
  invoicedate: "date",
  date: "date",
  factuurdatum: "date",
  datum: "date",
  paymentterm: "term",
  paymenttermdays: "term",
  term: "term",
  betalingstermijn: "term",
  days: "term",
  duedate: "dueDate",
  vervaldatum: "dueDate",
  description: "description",
  omschrijving: "description",
  line: "description",
  quantity: "quantity",
  qty: "quantity",
  aantal: "quantity",
  price: "price",
  unitprice: "price",
  prijs: "price",
  tarief: "price",
  amount: "price",
  bedrag: "price",
  vatcode: "vatCode",
  vat: "vatCode",
  btw: "vatCode",
  btwcode: "vatCode",
  tax: "vatCode",
  account: "account",
  ledgeraccount: "account",
  grootboek: "account",
  grootboekrekening: "account",
  status: "status",
};

const STATUSES = {
  draft: "draft",
  concept: "draft",
  open: "open",
  sent: "open",
  verzonden: "open",
  verstuurd: "open",
  openstaand: "open",
  paid: "paid",
  betaald: "paid",
  voldaan: "paid",
};

export function invoiceCsvTemplate() {
  return `${INVOICE_CSV_HEADER}\n${EXAMPLE_ROWS}\n`;
}

/**
 * Parses invoice CSV text. Returns { error } or { rows } where every row is one
 * invoice, ready to save with the invoice store.
 */
export function parseInvoiceCsv(text, { type = "sales", invoices = [], accounts = [] } = {}) {
  const table = parseCsvTable(text);
  if (!table.length) return { error: "The file is empty." };

  const fields = headerFields(table[0], COLUMNS);
  if (!fields.includes("contact") || !fields.includes("description")) {
    return { error: "No contact or description column found. Start the file with the template header." };
  }

  const defaultAccount = type === "sales" ? "3000" : "4600";
  const accountCodes = new Set(accounts.map((account) => account.code));
  const taken = new Set(
    invoices.filter((invoice) => invoice.type === type).map((invoice) => String(invoice.number || "").toLowerCase())
  );

  const groups = new Map();
  table.slice(1).forEach((cells, index) => {
    const values = {};
    fields.forEach((field, position) => {
      if (field) values[field] = String(cells[position] ?? "").trim();
    });

    const key = values.number ? `n:${values.number.toLowerCase()}` : `r:${index}`;
    const group = groups.get(key) || { line: index + 2, head: values, lines: [], problems: [] };
    if (!groups.has(key)) groups.set(key, group);

    const price = parseNumber(values.price);
    const quantity = parseNumber(values.quantity);
    const account = values.account || defaultAccount;
    if (!values.description) group.problems.push("a line has no description");
    if (price === null) group.problems.push("a line has no price");
    if (values.account && !accountCodes.has(account)) group.problems.push(`account ${account} is not in the chart of accounts`);

    group.lines.push({
      description: values.description || "",
      quantity: quantity === null ? 1 : quantity,
      price: price === null ? 0 : price,
      vatCode: normalizeVatCode(values.vatCode),
      accountCode: account,
    });
  });

  const pool = invoices.slice();
  const rows = [];

  groups.forEach((group) => {
    const values = group.head;
    const problems = [...group.problems];
    if (!values.contact) problems.push("contact missing");

    const date = values.date ? parseDate(values.date) : todayIso();
    if (values.date && !date) problems.push("invoice date not recognised");
    const dueDate = values.dueDate ? parseDate(values.dueDate) : "";
    if (values.dueDate && !dueDate) problems.push("due date not recognised");

    const term = parseNumber(values.term);
    const paymentTermDays = term === null ? 30 : Math.round(term);
    const number = values.number || nextInvoiceNumber(pool, type);
    const status = STATUSES[String(values.status || "").toLowerCase().replace(/[^a-z]/g, "")] || "open";
    const invoiceDate = date || todayIso();
    const netAmount = round2(group.lines.reduce((sum, line) => sum + line.quantity * line.price, 0));

    const invoice = {
      type,
      number,
      contactName: values.contact || "",
      date: invoiceDate,
      paymentTermDays,
      dueDate: dueDate || paymentDueDate(invoiceDate, paymentTermDays),
      status,
      notes: "",
      lines: group.lines,
      netAmount,
      paidDate: status === "paid" ? invoiceDate : "",
    };

    pool.push({ type, number });
    const duplicate = taken.has(number.toLowerCase());
    if (!duplicate) taken.add(number.toLowerCase());

    rows.push({
      line: group.line,
      title: `${values.contact || "No contact"} · ${number}`,
      subtitle: `${invoiceDate} · ${group.lines.length} line${group.lines.length === 1 ? "" : "s"} · net ${formatEUR(netAmount, 2)}`,
      state: duplicate ? "duplicate" : problems.length ? "problem" : "ready",
      note: duplicate ? "This number is already in the register" : problems[0],
      data: invoice,
    });
  });

  if (!rows.length) return { error: "The file has a header but no invoice rows." };
  return { rows };
}