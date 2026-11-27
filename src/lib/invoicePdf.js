// Builds a clean, text-based A4 invoice PDF (jsPDF), suitable for print or email.
import { VAT_CODES, documentTotals } from "@/lib/accounting";
import { vatBreakdown } from "@/lib/vat";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";

const INK = [42, 50, 68];
const GREY = [109, 120, 140];
const SOFT = [154, 164, 182];
const RULE = [226, 231, 239];

export async function downloadInvoicePdf(invoice, settings = {}) {
  const { jsPDF } = await import("jspdf");
  const totals = documentTotals(invoice);
  const vatGroups = vatBreakdown(totals.lines);

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const right = pageWidth - margin;

  const numberLabel = invoice.creditOf ? "Credit note" : invoice.type === "purchase" ? "Purchase invoice" : "Invoice";
  const title = invoice.creditOf ? "CREDIT NOTE" : invoice.type === "purchase" ? "PURCHASE INVOICE" : "INVOICE";

  const write = (text, x, y, { size = 9.5, bold = false, color = INK, align = "left" } = {}) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(String(text), x, y, { align });
  };

  const rule = (y) => {
    doc.setDrawColor(RULE[0], RULE[1], RULE[2]);
    doc.setLineWidth(0.6);
    doc.line(margin, y, right, y);
  };

  doc.setProperties({ title: `${numberLabel} ${invoice.number}`, creator: settings.companyName || "MyBusiness" });

  let y = 64;
  write(settings.companyName || "MyBusiness B.V.", margin, y, { size: 16, bold: true });
  y += 16;
  const addressLines = [settings.street, [settings.postalCode, settings.city].filter(Boolean).join(" "), settings.email].filter(
    (line) => line && String(line).trim()
  );
  addressLines.forEach((line) => {
    write(line, margin, y, { size: 9, color: GREY });
    y += 12;
  });

  write(title, right, 64, { size: 10, bold: true, color: GREY, align: "right" });
  write(`${numberLabel} ${invoice.number}`, right, 82, { size: 9.5, align: "right" });
  write(`Date ${formatDate(invoice.date)}`, right, 96, { size: 9.5, align: "right" });
  if (invoice.dueDate) write(`Due ${formatDate(invoice.dueDate)}`, right, 110, { size: 9.5, align: "right" });

  y = Math.max(y, invoice.dueDate ? 126 : 112) + 10;
  rule(y);
  y += 26;

  write("BILL TO", margin, y, { size: 8, bold: true, color: SOFT });
  write(`KvK ${settings.kvk || "—"} · VAT ${settings.taxNumber || "—"}`, right, y, { size: 8.5, color: SOFT, align: "right" });
  y += 15;
  write(invoice.contactName || "—", margin, y, { size: 11, bold: true });
  y += 22;

  const COL = { qty: 300, price: 385, vat: 465, amount: right };

  const drawHead = () => {
    write("DESCRIPTION", margin, y, { size: 8, bold: true, color: SOFT });
    write("QTY", COL.qty, y, { size: 8, bold: true, color: SOFT, align: "right" });
    write("PRICE", COL.price, y, { size: 8, bold: true, color: SOFT, align: "right" });
    write("VAT", COL.vat, y, { size: 8, bold: true, color: SOFT, align: "right" });
    write("AMOUNT", COL.amount, y, { size: 8, bold: true, color: SOFT, align: "right" });
    y += 8;
    rule(y);
    y += 14;
  };

  const ensure = (needed) => {
    if (y + needed <= pageHeight - 90) return;
    doc.addPage();
    y = 64;
    drawHead();
  };

  drawHead();

  totals.lines.forEach((line) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const description = doc.splitTextToSize(line.description || "—", 220);
    const rowHeight = Math.max(16, description.length * 12);
    ensure(rowHeight + 6);

    description.forEach((text, index) => write(text, margin, y + index * 12));
    write(formatNumber(line.quantity, 2), COL.qty, y, { align: "right" });
    write(formatEUR(line.price, 2), COL.price, y, { align: "right" });
    write(VAT_CODES[line.vatCode]?.label || "—", COL.vat, y, { size: 9, align: "right" });
    write(formatEUR(line.net, 2), COL.amount, y, { bold: true, align: "right" });

    y += rowHeight + 4;
    rule(y);
    y += 12;
  });

  ensure(vatGroups.length * 14 + 90);

  const labelX = right - 227;
  write("Net", labelX, y, { color: GREY });
  write(formatEUR(totals.net, 2), right, y, { align: "right" });
  y += 14;

  vatGroups.forEach((group) => {
    write(`VAT ${group.rate}% over ${formatEUR(group.base, 2)}`, labelX, y, { size: 9, color: GREY });
    write(formatEUR(group.vat, 2), right, y, { size: 9, align: "right" });
    y += 13;
  });

  doc.setFillColor(242, 245, 250);
  doc.rect(labelX - 6, y - 10, right - labelX + 6, 18, "F");
  write("VAT total (BTW)", labelX, y, { size: 9.5, bold: true });
  write(formatEUR(totals.vat, 2), right, y, { size: 9.5, bold: true, align: "right" });
  y += 16;

  rule(y);
  y += 17;
  write("Total incl. VAT", labelX, y, { size: 11.5, bold: true });
  write(formatEUR(totals.total, 2), right, y, { size: 11.5, bold: true, align: "right" });
  y += 26;

  if (invoice.notes) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const notes = doc.splitTextToSize(invoice.notes, right - margin);
    ensure(notes.length * 12 + 10);
    notes.forEach((text) => {
      write(text, margin, y, { size: 9, color: GREY });
      y += 12;
    });
    y += 6;
  }

  if (invoice.dueDate) {
    ensure(24);
    write(
      `Please pay ${formatEUR(totals.total, 2)} before ${formatDate(invoice.dueDate)} with reference ${invoice.number}.`,
      margin,
      y,
      { size: 9, color: GREY }
    );
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    write(`${settings.companyName || "MyBusiness"} · ${numberLabel} ${invoice.number}`, margin, pageHeight - 34, { size: 8, color: SOFT });
    write(`Page ${page} of ${pages}`, right, pageHeight - 34, { size: 8, color: SOFT, align: "right" });
  }

  doc.save(`${invoice.number}.pdf`);
}