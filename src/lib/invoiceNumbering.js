// Sequential invoice numbering for sales invoices. The counter lives in settings
// (invoiceNumberNext) so the last used number is remembered even after an invoice
// is deleted. A prefix may contain {year}, which is filled with the current year.

const DEFAULT_PREFIX = "INV-{year}-";
const DIGITS = 3;

export function invoiceNumberingEnabled(settings) {
  return settings?.autoInvoiceNumber !== false;
}

export function resolvePrefix(prefix, year = new Date().getFullYear()) {
  return String(prefix ?? DEFAULT_PREFIX).replace(/\{year\}/g, String(year));
}

export function formatInvoiceNumber(prefix, sequence) {
  return `${prefix}${String(Math.max(1, Math.round(sequence))).padStart(DIGITS, "0")}`;
}

// The sequence behind a number that uses this prefix, or 0 when it does not match.
export function sequenceFromNumber(number, prefix) {
  const rest = String(number || "").slice(prefix.length);
  return /^\d+$/.test(rest) ? Number(rest) : 0;
}

function highestInvoices(invoices, prefix) {
  return (invoices || []).reduce((max, invoice) => Math.max(max, sequenceFromNumber(invoice?.number, prefix)), 0);
}

// The number the next sales invoice gets: the stored counter, or one above the
// highest invoice already using the prefix, skipping numbers that are taken.
export function nextInvoiceNumberFor(settings, invoices) {
  const prefix = resolvePrefix(settings?.invoiceNumberPrefix);
  const stored = Math.round(Number(settings?.invoiceNumberNext) || 0);
  let sequence = stored >= 1 ? stored : highestInvoices(invoices, prefix) + 1;
  const taken = new Set((invoices || []).map((invoice) => String(invoice?.number || "")));
  let number = formatInvoiceNumber(prefix, sequence);
  while (taken.has(number) && sequence < 99999) {
    sequence += 1;
    number = formatInvoiceNumber(prefix, sequence);
  }
  return { prefix, sequence, number };
}