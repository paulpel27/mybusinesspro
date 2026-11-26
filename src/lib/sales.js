// Sales module: quotations, recurring contracts, sales items, reminders and sales reporting.
import { documentTotals, isOutstanding, nextInvoiceNumber, round2 } from "@/lib/accounting";

export const QUOTE_STATUSES = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  rejected: "Rejected",
  invoiced: "Invoiced",
};

export const QUOTE_STATUS_TONES = {
  draft: "neutral",
  sent: "accent",
  accepted: "ok",
  rejected: "danger",
  invoiced: "warn",
};

export const CONTRACT_FREQUENCIES = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

export const UNITS = {
  hour: "Hour",
  day: "Day",
  piece: "Piece",
  month: "Month",
  project: "Project",
};

export const REMINDER_LEVELS = [
  { level: 1, days: 7, fee: 15, label: "First reminder" },
  { level: 2, days: 21, fee: 25, label: "Second reminder" },
  { level: 3, days: 42, fee: 40, label: "Final demand" },
];

export function nextNumber(records, prefix) {
  const year = new Date().getFullYear();
  const highest = records.reduce((max, record) => {
    const match = String(record.number || "").match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix}-${year}-${String(highest + 1).padStart(3, "0")}`;
}

export function nextQuoteNumber(quotations) {
  return nextNumber(quotations, "Q");
}

export function nextCreditNumber(invoices) {
  return nextNumber(invoices.filter((invoice) => invoice.creditOf), "CR");
}

export function paymentDueDate(date, termDays) {
  if (!date) return "";
  const due = new Date(`${date}T00:00:00Z`);
  due.setUTCDate(due.getUTCDate() + (Number(termDays) || 0));
  return due.toISOString().slice(0, 10);
}

export function advanceDate(iso, frequency) {
  const date = new Date(`${iso}T00:00:00Z`);
  if (frequency === "yearly") date.setUTCFullYear(date.getUTCFullYear() + 1);
  else if (frequency === "quarterly") date.setUTCMonth(date.getUTCMonth() + 3);
  else date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString().slice(0, 10);
}

export function contractDue(contract, today) {
  return contract.active !== false && Boolean(contract.nextRunDate) && contract.nextRunDate <= today;
}

export function quoteTotals(quote) {
  return documentTotals({ type: "sales", lines: quote.lines });
}

export function acceptedUninvoiced(quotations) {
  return quotations.filter((quote) => quote.status === "accepted" && !quote.invoiceId);
}

// Invoice for an accepted quotation: a draft, so it is only booked once it is sent.
export function quoteInvoicePayload(quote, invoices, today, termDays = 30) {
  const totals = quoteTotals(quote);
  return {
    type: "sales",
    number: nextInvoiceNumber(invoices, "sales"),
    contactName: quote.contactName,
    description: quote.description || `From quotation ${quote.number}`,
    date: today,
    paymentTermDays: termDays,
    dueDate: paymentDueDate(today, termDays),
    status: "draft",
    quoteId: quote.id,
    notes: quote.notes || "",
    lines: quote.lines,
    netAmount: totals.net,
  };
}

export function postedSalesInvoices(invoices) {
  return invoices.filter((invoice) => invoice.type === "sales" && (invoice.status || "open") !== "draft");
}

export function salesRevenue(invoices, from, to) {
  return postedSalesInvoices(invoices)
    .filter((invoice) => invoice.date >= from && invoice.date <= to)
    .reduce(
      (sum, invoice) => {
        const totals = documentTotals(invoice);
        const sign = invoice.creditOf ? -1 : 1;
        return {
          net: round2(sum.net + totals.net * sign),
          vat: round2(sum.vat + totals.vat * sign),
          total: round2(sum.total + totals.total * sign),
          count: sum.count + sign,
        };
      },
      { net: 0, vat: 0, total: 0, count: 0 }
    );
}

export function revenueByContact(invoices, from, to) {
  const map = new Map();
  postedSalesInvoices(invoices)
    .filter((invoice) => invoice.date >= from && invoice.date <= to)
    .forEach((invoice) => {
      const totals = documentTotals(invoice);
      const sign = invoice.creditOf ? -1 : 1;
      const current = map.get(invoice.contactName) || { contact: invoice.contactName, net: 0, count: 0, open: 0 };
      current.net = round2(current.net + totals.net * sign);
      current.count += sign;
      if (isOutstanding(invoice)) current.open = round2(current.open + totals.total);
      map.set(invoice.contactName, current);
    });
  return [...map.values()].sort((a, b) => b.net - a.net);
}

export function revenueByItem(invoices, items, from, to) {
  const map = new Map();
  postedSalesInvoices(invoices)
    .filter((invoice) => invoice.date >= from && invoice.date <= to)
    .forEach((invoice) => {
      const sign = invoice.creditOf ? -1 : 1;
      documentTotals(invoice).lines.forEach((line) => {
        const key = line.itemId || line.description || "Other";
        const item = items.find((entry) => entry.id === line.itemId);
        const current = map.get(key) || {
          key,
          name: item ? item.name : line.description || "Other",
          code: item ? item.code : "",
          quantity: 0,
          net: 0,
        };
        current.quantity = round2(current.quantity + line.quantity * sign);
        current.net = round2(current.net + line.net * sign);
        map.set(key, current);
      });
    });
  return [...map.values()].sort((a, b) => b.net - a.net);
}

export function quoteStats(quotations) {
  const counts = { draft: 0, sent: 0, accepted: 0, rejected: 0, invoiced: 0 };
  let openValue = 0;
  quotations.forEach((quote) => {
    counts[quote.status] = (counts[quote.status] || 0) + 1;
    if (quote.status === "sent" || quote.status === "accepted") openValue = round2(openValue + quoteTotals(quote).total);
  });
  return { ...counts, openValue };
}

export function suggestedReminder(invoice, today) {
  const due = invoice.dueDate || invoice.date;
  if (!due) return null;
  const days = Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${due}T00:00:00Z`)) / 86400000);
  if (days <= 0) return null;
  const sent = (invoice.reminders || []).length;
  const next = REMINDER_LEVELS[Math.min(sent, REMINDER_LEVELS.length - 1)];
  if (days < REMINDER_LEVELS[0].days) return null;
  return { ...next, daysOverdue: days };
}

// Next reminder step for an overdue invoice, or null when nothing is due yet.
export function reminderDue(invoice, today) {
  if (!isOutstanding(invoice)) return null;
  const due = invoice.dueDate || invoice.date;
  if (!due) return null;
  const daysOverdue = Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${due}T00:00:00Z`)) / 86400000);
  const sent = (invoice.reminders || []).length;
  if (daysOverdue < REMINDER_LEVELS[0].days || sent >= REMINDER_LEVELS.length) return null;
  const step = REMINDER_LEVELS[sent];
  if (daysOverdue < step.days) return null;
  return { level: step.level, days: step.days, fee: step.fee, label: step.label, daysOverdue };
}

export function remindersDue(invoices, today) {
  return invoices
    .map((invoice) => ({ invoice, reminder: reminderDue(invoice, today) }))
    .filter((row) => row.reminder)
    .sort((a, b) => b.reminder.daysOverdue - a.reminder.daysOverdue);
}

export function daysSalesOutstanding(invoices, today, trailingRevenue) {
  const outstanding = postedSalesInvoices(invoices)
    .filter(isOutstanding)
    .reduce((sum, invoice) => sum + documentTotals(invoice).total, 0);
  if (!trailingRevenue) return 0;
  return round2((outstanding / trailingRevenue) * 365);
}