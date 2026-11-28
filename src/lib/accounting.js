// Double-entry accounting core (Nmbrs Financials style): chart of accounts, journals,
// VAT codes, trial balance, balance sheet, profit & loss and the VAT return.

export const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export const ACCOUNT_TYPES = {
  asset: { label: "Assets", normal: "debit", hint: "Bank, debtors, equipment" },
  liability: { label: "Liabilities", normal: "credit", hint: "Creditors, taxes, pension" },
  equity: { label: "Equity", normal: "credit", hint: "Capital, retained earnings" },
  revenue: { label: "Revenue", normal: "credit", hint: "Turnover and other income" },
  expense: { label: "Expenses", normal: "debit", hint: "Wages, rent, costs" },
};

export const ACCOUNT_TYPE_TONES = {
  asset: "accent",
  liability: "warn",
  equity: "neutral",
  revenue: "ok",
  expense: "neutral",
};

export const VAT_CODES = {
  "21": { label: "21% VAT", rate: 21, kind: "output" },
  "9": { label: "9% VAT", rate: 9, kind: "output" },
  "0": { label: "0% VAT", rate: 0, kind: "output" },
  V: { label: "Reverse charge", rate: 21, kind: "reverse" },
  E: { label: "EU service (0%)", rate: 0, kind: "eu" },
  N: { label: "No VAT", rate: 0, kind: "none" },
};

// Reads a VAT code as people write it in an import ("21", "21%", "hoog", "verlegd").
export function normalizeVatCode(value, fallback = "21") {
  const raw = String(value ?? "").trim();
  if (!raw) return fallback;
  if (raw.length === 1 && VAT_CODES[raw.toUpperCase()]) return raw.toUpperCase();
  const key = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (key === "21" || key === "hoog" || key === "high" || key === "standard") return "21";
  if (key === "9" || key === "laag" || key === "low") return "9";
  if (key === "0" || key === "nul" || key === "zero") return "0";
  if (key === "v" || key === "verlegd" || key === "reverse" || key === "reversecharge") return "V";
  if (key === "e" || key === "eu" || key === "euservice") return "E";
  if (key === "n" || key === "geen" || key === "none" || key === "novat") return "N";
  return fallback;
}

export const JOURNALS = {
  memorial: "Memoriaal",
  sales: "Sales",
  purchase: "Purchase",
  bank: "Bank",
  payroll: "Payroll",
};

export const BANK_ACCOUNT = "1100";
export const CASH_ACCOUNT = "1110";
export const DEBTORS_ACCOUNT = "1300";
export const VAT_RECEIVABLE_ACCOUNT = "1510";
export const VAT_PAYABLE_ACCOUNT = "1750";
export const CREDITORS_ACCOUNT = "1800";

// A compact RGS-style scheme, aligned with the codes the payroll and expense journals already use.
export const CHART_OF_ACCOUNTS = [
  { code: "0300", name: "Equipment & inventory", type: "asset" },
  { code: "1100", name: "Bank", type: "asset" },
  { code: "1110", name: "Cash", type: "asset" },
  { code: "1300", name: "Trade debtors", type: "asset" },
  { code: "1510", name: "VAT receivable", type: "asset" },
  { code: "1600", name: "Net wages payable", type: "liability" },
  { code: "1700", name: "Payroll tax payable", type: "liability" },
  { code: "1710", name: "Pension payable", type: "liability" },
  { code: "1720", name: "Social premiums payable", type: "liability" },
  { code: "1750", name: "VAT payable", type: "liability" },
  { code: "1800", name: "Trade creditors", type: "liability" },
  { code: "2000", name: "Share capital", type: "equity" },
  { code: "2100", name: "Retained earnings", type: "equity" },
  { code: "3000", name: "Revenue services", type: "revenue", vatCode: "21" },
  { code: "3100", name: "Revenue products", type: "revenue", vatCode: "21" },
  { code: "3900", name: "Other income", type: "revenue", vatCode: "N" },
  { code: "4000", name: "Wages & salaries", type: "expense" },
  { code: "4010", name: "Employer pension premium", type: "expense" },
  { code: "4020", name: "Employer social premiums", type: "expense" },
  { code: "4500", name: "Travel & other expenses", type: "expense", vatCode: "21" },
  { code: "4600", name: "Office & software", type: "expense", vatCode: "21" },
  { code: "4700", name: "Rent", type: "expense", vatCode: "21" },
  { code: "4800", name: "Marketing", type: "expense", vatCode: "21" },
  { code: "4900", name: "Depreciation", type: "expense" },
  { code: "5000", name: "Bank charges & other", type: "expense", vatCode: "N" },
];

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function shiftDay(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function findAccount(accounts, code) {
  return accounts.find((account) => account.code === code);
}

export function accountLabel(accounts, code) {
  const account = findAccount(accounts, code);
  return account ? `${account.code} · ${account.name}` : code || "—";
}

export function nextAccountCode(accounts) {
  const highest = accounts.reduce((max, account) => Math.max(max, Number(account.code) || 0), 0);
  return String(highest + 10).padStart(4, "0");
}

export function nextInvoiceNumber(invoices, type) {
  const prefix = type === "sales" ? "INV" : "PUR";
  const year = new Date().getFullYear();
  const highest = invoices
    .filter((invoice) => invoice.type === type)
    .reduce((max, invoice) => {
      const match = String(invoice.number || "").match(/(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
  return `${prefix}-${year}-${String(highest + 1).padStart(3, "0")}`;
}

// Splits VAT out of the entered lines: a revenue line with a VAT code gets an output
// VAT line, an expense line an input VAT line. Reverse charge gets both, netting to zero.
export function expandVatLines(lines = []) {
  const out = [];
  lines.forEach((line) => {
    const debit = round2(line.debit);
    const credit = round2(line.credit);
    if (!debit && !credit) return;
    out.push({
      account: line.account,
      description: line.description || "",
      debit,
      credit,
      vatCode: line.vatCode || "",
      generated: false,
    });
    const code = VAT_CODES[line.vatCode];
    if (!code || !code.rate) return;
    const vat = round2((debit || credit) * (code.rate / 100));
    if (!vat) return;
    if (code.kind === "reverse") {
      out.push({ account: VAT_RECEIVABLE_ACCOUNT, description: `VAT ${code.label}`, debit: vat, credit: 0, generated: true });
      out.push({ account: VAT_PAYABLE_ACCOUNT, description: `VAT ${code.label}`, debit: 0, credit: vat, generated: true });
      return;
    }
    if (debit > 0) {
      out.push({ account: VAT_RECEIVABLE_ACCOUNT, description: `Input VAT ${code.label}`, debit: vat, credit: 0, generated: true });
    } else {
      out.push({ account: VAT_PAYABLE_ACCOUNT, description: `Output VAT ${code.label}`, debit: 0, credit: vat, generated: true });
    }
  });
  return out;
}

export function entryTotals(lines = []) {
  const debit = round2(lines.reduce((sum, line) => sum + round2(line.debit), 0));
  const credit = round2(lines.reduce((sum, line) => sum + round2(line.credit), 0));
  return { debit, credit, difference: round2(debit - credit), balanced: Math.abs(debit - credit) < 0.01 };
}

export function netBalance(account, movement) {
  if (!movement) return 0;
  const normal = ACCOUNT_TYPES[account?.type]?.normal || "debit";
  return round2(normal === "debit" ? movement.debit - movement.credit : movement.credit - movement.debit);
}

export function accountMovements(entries, from, to) {
  const map = new Map();
  entries.forEach((entry) => {
    const date = String(entry.date || "");
    if (from && date < from) return;
    if (to && date > to) return;
    (entry.lines || []).forEach((line) => {
      const current = map.get(line.account) || { debit: 0, credit: 0 };
      current.debit += round2(line.debit);
      current.credit += round2(line.credit);
      map.set(line.account, current);
    });
  });
  return map;
}

export function trialBalance(accounts, entries, from, to) {
  const before = accountMovements(entries, null, shiftDay(from, -1));
  const period = accountMovements(entries, from, to);
  const rows = accounts
    .filter((account) => account.active !== false)
    .slice()
    .sort((a, b) => String(a.code).localeCompare(String(b.code)))
    .map((account) => {
      const movement = period.get(account.code) || { debit: 0, credit: 0 };
      const opening = netBalance(account, before.get(account.code));
      const closing = round2(opening + netBalance(account, movement));
      return { account, opening, debit: round2(movement.debit), credit: round2(movement.credit), closing };
    })
    .filter((row) => row.debit || row.credit || row.opening || row.closing);
  const totals = rows.reduce(
    (sum, row) => ({ debit: round2(sum.debit + row.debit), credit: round2(sum.credit + row.credit) }),
    { debit: 0, credit: 0 }
  );
  return { rows, totals, balanced: Math.abs(totals.debit - totals.credit) < 0.01 };
}

export function profitLoss(accounts, entries, from, to) {
  const movement = accountMovements(entries, from, to);
  const rowsFor = (type) =>
    accounts
      .filter((account) => account.type === type && account.active !== false)
      .slice()
      .sort((a, b) => String(a.code).localeCompare(String(b.code)))
      .map((account) => ({ account, amount: netBalance(account, movement.get(account.code)) }))
      .filter((row) => row.amount !== 0);
  const revenue = rowsFor("revenue");
  const expenses = rowsFor("expense");
  const revenueTotal = round2(revenue.reduce((sum, row) => sum + row.amount, 0));
  const expenseTotal = round2(expenses.reduce((sum, row) => sum + row.amount, 0));
  return { revenue, expenses, revenueTotal, expenseTotal, result: round2(revenueTotal - expenseTotal) };
}

export function balanceSheet(accounts, entries, to) {
  const movement = accountMovements(entries, null, to);
  const rowsFor = (type) =>
    accounts
      .filter((account) => account.type === type && account.active !== false)
      .slice()
      .sort((a, b) => String(a.code).localeCompare(String(b.code)))
      .map((account) => ({ account, amount: netBalance(account, movement.get(account.code)) }))
      .filter((row) => row.amount !== 0);
  const assets = rowsFor("asset");
  const liabilities = rowsFor("liability");
  const equity = rowsFor("equity");
  const pl = profitLoss(accounts, entries, "0000-01-01", to);
  const assetTotal = round2(assets.reduce((sum, row) => sum + row.amount, 0));
  const liabilityTotal = round2(liabilities.reduce((sum, row) => sum + row.amount, 0));
  const equityTotal = round2(equity.reduce((sum, row) => sum + row.amount, 0) + pl.result);
  return {
    assets,
    liabilities,
    equity,
    assetTotal,
    liabilityTotal,
    equityTotal,
    result: pl.result,
    difference: round2(assetTotal - (liabilityTotal + equityTotal)),
    balanced: Math.abs(assetTotal - (liabilityTotal + equityTotal)) < 0.01,
  };
}

export function vatReturn(accounts, entries, from, to) {
  const byCode = new Map(accounts.map((account) => [account.code, account]));
  const empty = () => ({ base: 0, vat: 0 });
  const boxes = { high: empty(), low: empty(), zero: empty(), reverse: empty(), inputHigh: empty(), inputOther: empty() };
  let outputVat = 0;
  let inputVat = 0;

  entries
    .filter((entry) => (!from || entry.date >= from) && (!to || entry.date <= to))
    .forEach((entry) => {
      (entry.lines || []).forEach((line) => {
        const code = VAT_CODES[line.vatCode];
        if (!code) return;
        const account = byCode.get(line.account);
        const isRevenue = account?.type === "revenue";
        const amount = round2((line.debit || 0) - (line.credit || 0));
        const base = isRevenue ? -amount : amount;
        const vat = round2((base * code.rate) / 100);
        if (code.kind === "reverse") {
          boxes.reverse.base = round2(boxes.reverse.base + base);
          boxes.reverse.vat = round2(boxes.reverse.vat + vat);
          outputVat = round2(outputVat + vat);
          inputVat = round2(inputVat + vat);
          return;
        }
        if (isRevenue) {
          outputVat = round2(outputVat + vat);
          if (code.rate === 21) {
            boxes.high.base = round2(boxes.high.base + base);
            boxes.high.vat = round2(boxes.high.vat + vat);
          } else if (code.rate === 9) {
            boxes.low.base = round2(boxes.low.base + base);
            boxes.low.vat = round2(boxes.low.vat + vat);
          } else {
            boxes.zero.base = round2(boxes.zero.base + base);
          }
          return;
        }
        inputVat = round2(inputVat + vat);
        if (code.rate === 21) {
          boxes.inputHigh.base = round2(boxes.inputHigh.base + base);
          boxes.inputHigh.vat = round2(boxes.inputHigh.vat + vat);
        } else {
          boxes.inputOther.base = round2(boxes.inputOther.base + base);
          boxes.inputOther.vat = round2(boxes.inputOther.vat + vat);
        }
      });
    });

  return { boxes, outputVat, inputVat, payable: round2(outputVat - inputVat) };
}

export function periodRange(year, quarter) {
  const q = Number(quarter) || 1;
  const startMonth = (q - 1) * 3 + 1;
  const endMonth = startMonth + 2;
  const lastDay = new Date(Date.UTC(Number(year), endMonth, 0)).getUTCDate();
  return {
    from: `${year}-${String(startMonth).padStart(2, "0")}-01`,
    to: `${year}-${String(endMonth).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
    label: `Q${q} ${year}`,
  };
}

export function fiscalYear(year) {
  return { from: `${year}-01-01`, to: `${year}-12-31`, label: String(year) };
}

// Documents (invoices, quotations, contracts) carry lines; older records only have a net amount.
export function invoiceLines(invoice) {
  if (Array.isArray(invoice.lines) && invoice.lines.length > 0) {
    return invoice.lines.map((line) => {
      const quantity = Number(line.quantity) || 0;
      const price = Number(line.price) || 0;
      return {
        itemId: line.itemId || "",
        description: line.description || "",
        quantity,
        price,
        vatCode: line.vatCode || "21",
        accountCode: line.accountCode || (invoice.type === "sales" ? "3000" : "4600"),
        net: round2(quantity * price),
      };
    });
  }
  return [
    {
      itemId: invoice.itemId || "",
      description: invoice.description || "",
      quantity: 1,
      price: round2(invoice.netAmount),
      vatCode: invoice.vatCode || "21",
      accountCode: invoice.accountCode || (invoice.type === "sales" ? "3000" : "4600"),
      net: round2(invoice.netAmount),
    },
  ];
}

export function documentTotals(document) {
  const lines = invoiceLines(document);
  const net = round2(lines.reduce((sum, line) => sum + line.net, 0));
  const vat = round2(
    lines.reduce((sum, line) => {
      const code = VAT_CODES[line.vatCode];
      if (!code || code.kind === "reverse") return sum;
      return round2(sum + (line.net * code.rate) / 100);
    }, 0)
  );
  return { lines, net, vat, total: round2(net + vat) };
}

export function invoiceNet(invoice) {
  return documentTotals(invoice).net;
}

export function invoiceVat(invoice) {
  return documentTotals(invoice).vat;
}

export function invoiceTotal(invoice) {
  return documentTotals(invoice).total;
}

export function isOutstanding(invoice) {
  return (invoice.status || "open") === "open";
}

export function daysOverdue(invoice, today) {
  if (!invoice.dueDate) return 0;
  return Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${invoice.dueDate}T00:00:00Z`)) / 86400000);
}

export function invoicePostingLines(invoice) {
  const { lines, total } = documentTotals(invoice);
  const reversed = Boolean(invoice.creditOf);

  if (invoice.type === "sales") {
    if (reversed) {
      const out = [];
      lines.forEach((line) => {
        out.push({ account: line.accountCode, description: line.description, debit: line.net, credit: 0, vatCode: line.vatCode });
        const code = VAT_CODES[line.vatCode];
        if (code && code.rate && code.kind !== "reverse") {
          out.push({ account: VAT_PAYABLE_ACCOUNT, description: `VAT ${code.label}`, debit: round2((line.net * code.rate) / 100), credit: 0 });
        }
      });
      out.push({ account: DEBTORS_ACCOUNT, description: invoice.contactName, debit: 0, credit: total });
      return out;
    }
    return expandVatLines([
      { account: DEBTORS_ACCOUNT, description: invoice.contactName, debit: total, credit: 0 },
      ...lines.map((line) => ({ account: line.accountCode, description: line.description, debit: 0, credit: line.net, vatCode: line.vatCode })),
    ]);
  }

  if (reversed) {
    const out = [];
    lines.forEach((line) => {
      out.push({ account: line.accountCode, description: line.description, debit: 0, credit: line.net, vatCode: line.vatCode });
      const code = VAT_CODES[line.vatCode];
      if (code && code.rate && code.kind !== "reverse") {
        out.push({ account: VAT_RECEIVABLE_ACCOUNT, description: `VAT ${code.label}`, debit: 0, credit: round2((line.net * code.rate) / 100) });
      }
    });
    out.push({ account: CREDITORS_ACCOUNT, description: invoice.contactName, debit: total, credit: 0 });
    return out;
  }

  return expandVatLines([
    ...lines.map((line) => ({ account: line.accountCode, description: line.description, debit: line.net, credit: 0, vatCode: line.vatCode })),
    { account: CREDITORS_ACCOUNT, description: invoice.contactName, debit: 0, credit: total },
  ]);
}

export function invoicePaymentLines(invoice) {
  const total = invoiceTotal(invoice);
  return invoice.type === "sales"
    ? [
        { account: BANK_ACCOUNT, description: `Receipt ${invoice.number}`, debit: total, credit: 0 },
        { account: DEBTORS_ACCOUNT, description: `Receipt ${invoice.number}`, debit: 0, credit: total },
      ]
    : [
        { account: CREDITORS_ACCOUNT, description: `Payment ${invoice.number}`, debit: total, credit: 0 },
        { account: BANK_ACCOUNT, description: `Payment ${invoice.number}`, debit: 0, credit: total },
      ];
}

// Deterministic ids keep re-posting an edited invoice idempotent.
export function buildInvoiceEntries(invoice) {
  if ((invoice.status || "open") === "draft") return [];
  const lines = invoicePostingLines(invoice);
  const entries = [
    {
      id: `led-${invoice.id}`,
      date: invoice.date,
      journal: invoice.type === "sales" ? "sales" : "purchase",
      reference: invoice.number,
      description: `${invoice.creditOf ? "Credit note" : invoice.type === "sales" ? "Sales invoice" : "Purchase invoice"} ${invoice.number} · ${invoice.contactName}`,
      sourceId: invoice.id,
      sourceType: "invoice",
      status: "posted",
      lines,
      ...entryTotals(lines),
    },
  ];
  if (invoice.status === "paid" && !invoice.creditOf) {
    const payLines = invoicePaymentLines(invoice);
    entries.push({
      id: `led-${invoice.id}-pay`,
      date: invoice.paidDate || invoice.date,
      journal: "bank",
      reference: `Payment ${invoice.number}`,
      description: `${invoice.type === "sales" ? "Receipt" : "Payment"} ${invoice.contactName}`,
      sourceId: invoice.id,
      sourceType: "invoice-payment",
      status: "posted",
      lines: payLines,
      ...entryTotals(payLines),
    });
  }
  return entries;
}

export function buildPayrollEntry(journal) {
  const lines = (journal.lines || []).map((line) => ({
    account: line.account,
    description: line.accountName,
    debit: round2(line.debit),
    credit: round2(line.credit),
  }));
  return {
    id: `led-${journal.id}`,
    date: journal.date,
    journal: "payroll",
    reference: journal.reference,
    description: journal.description,
    sourceId: journal.id,
    sourceType: "payroll",
    status: "posted",
    lines,
    ...entryTotals(lines),
  };
}

export function agingBuckets(invoices, today) {
  const open = invoices.filter((invoice) => isOutstanding(invoice));
  const buckets = { current: 0, d30: 0, d60: 0, older: 0, total: 0, overdue: 0 };
  open.forEach((invoice) => {
    const days = daysOverdue(invoice, today);
    const total = invoiceTotal(invoice);
    buckets.total = round2(buckets.total + total);
    if (days <= 0) buckets.current = round2(buckets.current + total);
    else {
      buckets.overdue = round2(buckets.overdue + total);
      if (days <= 30) buckets.d30 = round2(buckets.d30 + total);
      else if (days <= 60) buckets.d60 = round2(buckets.d60 + total);
      else buckets.older = round2(buckets.older + total);
    }
  });
  return buckets;
}

export function businessMonitor(accounts, entries, invoices, year, today) {
  const range = fiscalYear(year);
  const quarter = Math.floor((Number(String(today).slice(5, 7)) - 1) / 3) + 1;
  const qRange = periodRange(year, quarter);
  const pl = profitLoss(accounts, entries, range.from, today);
  const movement = accountMovements(entries, null, today);
  const balanceOf = (code) => netBalance(findAccount(accounts, code), movement.get(code));
  const vat = vatReturn(accounts, entries, qRange.from, qRange.to);
  const receivable = agingBuckets(invoices.filter((invoice) => invoice.type === "sales"), today);
  const payable = agingBuckets(invoices.filter((invoice) => invoice.type === "purchase"), today);
  return {
    revenue: pl.revenueTotal,
    expenses: pl.expenseTotal,
    result: pl.result,
    bank: round2(balanceOf(BANK_ACCOUNT) + balanceOf(CASH_ACCOUNT)),
    vatDue: vat.payable,
    vatPeriod: qRange.label,
    receivable,
    payable,
  };
}

export function monthlyFinancials(accounts, entries, year, today) {
  const currentYear = String(today).slice(0, 4) === String(year);
  const lastMonth = currentYear ? Number(String(today).slice(5, 7)) : 12;
  const series = [];
  for (let month = 1; month <= lastMonth; month += 1) {
    const mm = String(month).padStart(2, "0");
    const lastDay = new Date(Date.UTC(Number(year), month, 0)).getUTCDate();
    const pl = profitLoss(accounts, entries, `${year}-${mm}-01`, `${year}-${mm}-${String(lastDay).padStart(2, "0")}`);
    series.push({
      month,
      label: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(Number(year), month - 1, 1))),
      revenue: pl.revenueTotal,
      expenses: pl.expenseTotal,
      result: pl.result,
    });
  }
  return series;
}

export function financialKpis(accounts, entries, invoices, year, today) {
  const sheet = balanceSheet(accounts, entries, today);
  const pl = profitLoss(accounts, entries, `${year}-01-01`, today);
  const yearAgo = shiftDay(today, -365);
  const trailingRevenue = profitLoss(accounts, entries, yearAgo, today).revenueTotal;
  const receivable = agingBuckets(invoices.filter((invoice) => invoice.type === "sales"), today).total;
  return {
    workingCapital: round2(sheet.assetTotal - sheet.liabilityTotal),
    solvency: sheet.assetTotal ? round2((sheet.equityTotal / sheet.assetTotal) * 100) : 0,
    profitability: pl.revenueTotal ? round2((pl.result / pl.revenueTotal) * 100) : 0,
    dso: trailingRevenue ? round2((receivable / trailingRevenue) * 365) : 0,
  };
}