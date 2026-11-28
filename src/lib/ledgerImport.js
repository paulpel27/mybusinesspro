// CSV import for the accounting modules: journal entries (grouped into one entry
// per reference) and the chart of accounts.
import { headerFields, parseCsvTable, parseDate, parseNumber } from "@/lib/csv";
import { ACCOUNT_TYPES, JOURNALS, entryTotals, expandVatLines, normalizeVatCode, todayIso } from "@/lib/accounting";
import { formatEUR } from "@/lib/format";

export const ENTRY_CSV_HEADER = "Date;Journal;Reference;Description;Account;Debit;Credit;VAT code";

const ENTRY_EXAMPLE = [
  "2026-11-02;memorial;MEM-2026-011;Rent November;4700;1200;;21",
  "2026-11-02;memorial;MEM-2026-011;Rent November;1800;;1452;",
].join("\n");

const ENTRY_COLUMNS = {
  date: "date",
  datum: "date",
  boekdatum: "date",
  journal: "journal",
  dagboek: "journal",
  reference: "reference",
  ref: "reference",
  document: "reference",
  referentie: "reference",
  invoice: "reference",
  factuurnummer: "reference",
  description: "description",
  omschrijving: "description",
  memo: "description",
  account: "account",
  accountcode: "account",
  ledgeraccount: "account",
  grootboek: "account",
  grootboekrekening: "account",
  rekening: "account",
  debit: "debit",
  debet: "debit",
  credit: "credit",
  vatcode: "vatCode",
  vat: "vatCode",
  btw: "vatCode",
  btwcode: "vatCode",
  tax: "vatCode",
};

const JOURNAL_KEYS = {
  memorial: "memorial",
  memoriaal: "memorial",
  general: "memorial",
  sales: "sales",
  verkoop: "sales",
  revenue: "sales",
  purchase: "purchase",
  inkoop: "purchase",
  bank: "bank",
  kas: "bank",
  cash: "bank",
  payroll: "payroll",
  loon: "payroll",
  lonen: "payroll",
};

export const ACCOUNT_CSV_HEADER = "Code;Name;Type;VAT code";

const ACCOUNT_EXAMPLE = ["6000;Travel & accommodation;expense;21", "6010;Training & courses;expense;N"].join("\n");

const ACCOUNT_COLUMNS = {
  code: "code",
  accountcode: "code",
  rekeningnummer: "code",
  nummer: "code",
  name: "name",
  accountname: "name",
  naam: "name",
  omschrijving: "name",
  type: "type",
  accounttype: "type",
  soort: "type",
  category: "type",
  vatcode: "vatCode",
  vat: "vatCode",
  btw: "vatCode",
  btwcode: "vatCode",
};

const ACCOUNT_TYPE_KEYS = {
  asset: "asset",
  assets: "asset",
  activa: "asset",
  liability: "liability",
  liabilities: "liability",
  passiva: "liability",
  schuld: "liability",
  equity: "equity",
  eigenvermogen: "equity",
  vermogen: "equity",
  revenue: "revenue",
  opbrengst: "revenue",
  omzet: "revenue",
  income: "revenue",
  expense: "expense",
  expenses: "expense",
  kosten: "expense",
  uitgaven: "expense",
};

export function entryCsvTemplate() {
  return `${ENTRY_CSV_HEADER}\n${ENTRY_EXAMPLE}\n`;
}

export function accountCsvTemplate() {
  return `${ACCOUNT_CSV_HEADER}\n${ACCOUNT_EXAMPLE}\n`;
}

/**
 * Parses journal entry CSV text. Rows that share a reference become one balanced
 * entry, with the VAT lines split off exactly like the entry dialog does.
 */
export function parseEntryCsv(text, { accounts = [], entries = [] } = {}) {
  const table = parseCsvTable(text);
  if (!table.length) return { error: "The file is empty." };

  const fields = headerFields(table[0], ENTRY_COLUMNS);
  if (!fields.includes("account") || !fields.includes("debit") || !fields.includes("credit")) {
    return { error: "No account, debit or credit column found. Start the file with the template header." };
  }

  const codes = new Set(accounts.map((account) => account.code));
  const existing = new Set(entries.map((entry) => `${String(entry.reference || "").toLowerCase()}|${entry.date || ""}`));

  const groups = new Map();
  table.slice(1).forEach((cells, index) => {
    const values = {};
    fields.forEach((field, position) => {
      if (field) values[field] = String(cells[position] ?? "").trim();
    });

    const key = values.reference ? `ref:${values.reference.toLowerCase()}|${values.date || ""}` : `row:${index}`;
    const group = groups.get(key) || { line: index + 2, head: values, lines: [], problems: [] };
    if (!groups.has(key)) groups.set(key, group);

    const debit = parseNumber(values.debit) || 0;
    const credit = parseNumber(values.credit) || 0;
    if (!values.account) group.problems.push("a line has no account");
    else if (!codes.has(values.account)) group.problems.push(`account ${values.account} is not in the chart of accounts`);
    if (!debit && !credit) group.problems.push("a line has no amount");
    if (debit && credit) group.problems.push("a line has both debit and credit");

    group.lines.push({
      account: values.account || "",
      description: values.description || "",
      debit,
      credit,
      vatCode: normalizeVatCode(values.vatCode, "N"),
    });
  });

  const rows = [];
  groups.forEach((group) => {
    const head = group.head;
    const problems = [...group.problems];
    const date = head.date ? parseDate(head.date) : todayIso();
    if (head.date && !date) problems.push("date not recognised");
    const journal = JOURNAL_KEYS[String(head.journal || "").toLowerCase().replace(/[^a-z]/g, "")] || "memorial";
    const usable = group.lines.filter((line) => line.account && (line.debit || line.credit));
    if (usable.length < 2) problems.push("an entry needs at least two lines");

    const lines = expandVatLines(usable);
    const totals = entryTotals(lines);
    if (usable.length >= 2 && !totals.balanced) {
      problems.push(`debit and credit differ by ${formatEUR(totals.difference, 2)}`);
    }

    const reference = head.reference || "";
    const entry = {
      date: date || todayIso(),
      journal,
      reference,
      description: head.description || usable[0]?.description || "Imported entry",
      lines,
      ...totals,
      status: "posted",
      sourceType: "manual",
    };

    const duplicate = Boolean(reference) && existing.has(`${reference.toLowerCase()}|${entry.date}`);

    rows.push({
      line: group.line,
      title: reference || entry.description,
      subtitle: `${entry.date} · ${JOURNALS[journal]} · ${formatEUR(totals.debit, 2)}`,
      state: duplicate ? "duplicate" : problems.length ? "problem" : "ready",
      note: duplicate ? "This reference and date are already booked" : problems[0],
      data: entry,
    });
  });

  if (!rows.length) return { error: "The file has a header but no entry rows." };
  return { rows };
}

/** Parses a chart of accounts CSV into ledger accounts. */
export function parseAccountCsv(text, { accounts = [] } = {}) {
  const table = parseCsvTable(text);
  if (!table.length) return { error: "The file is empty." };

  const fields = headerFields(table[0], ACCOUNT_COLUMNS);
  if (!fields.includes("code") || !fields.includes("name") || !fields.includes("type")) {
    return { error: "No code, name or type column found. Start the file with the template header." };
  }

  const taken = new Set(accounts.map((account) => account.code));
  const rows = [];

  table.slice(1).forEach((cells, index) => {
    const values = {};
    fields.forEach((field, position) => {
      if (field) values[field] = String(cells[position] ?? "").trim();
    });

    const problems = [];
    const code = String(values.code || "").trim();
    const name = values.name || "";
    const type = ACCOUNT_TYPE_KEYS[String(values.type || "").toLowerCase().replace(/[^a-z]/g, "")];
    const vatCode = normalizeVatCode(values.vatCode, "");

    if (!/^\d{3,5}$/.test(code)) problems.push("code must be 3 to 5 digits");
    if (!name) problems.push("name missing");
    if (!type) problems.push("type must be assets, liabilities, equity, revenue or expenses");
    if (values.vatCode && !vatCode) problems.push("VAT code not recognised");

    const account = { code, name, type: type || "expense", vatCode, active: true };
    const duplicate = taken.has(code);
    if (!duplicate) taken.add(code);

    rows.push({
      line: index + 2,
      title: `${code || "No code"} · ${name || "No name"}`,
      subtitle: `${ACCOUNT_TYPES[account.type]?.label || account.type}${vatCode ? ` · VAT ${vatCode}` : ""}`,
      state: duplicate ? "duplicate" : problems.length ? "problem" : "ready",
      note: duplicate ? "This account code already exists" : problems[0],
      data: account,
    });
  });

  if (!rows.length) return { error: "The file has a header but no account rows." };
  return { rows };
}