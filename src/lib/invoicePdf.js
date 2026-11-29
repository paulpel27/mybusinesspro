// Builds a clean, text-based A4 invoice PDF (jsPDF) in one of the layouts from
// invoiceTemplates.js, with the company logo and contact details from settings.
import { VAT_CODES, documentTotals } from "@/lib/accounting";
import { vatBreakdown } from "@/lib/vat";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { normalizeTemplate } from "@/lib/invoiceTemplates";

const INK = [42, 50, 68];
const GREY = [109, 120, 140];
const SOFT = [154, 164, 182];
const RULE = [226, 231, 239];
const ACCENT = [76, 99, 210];
const WASH = [242, 245, 250];
const WHITE = [255, 255, 255];
const ON_ACCENT = [226, 232, 255];

function logoFormat(dataUrl) {
  if (dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg")) return "JPEG";
  if (dataUrl.startsWith("data:image/webp")) return "WEBP";
  return "PNG";
}

export async function downloadInvoicePdf(invoice, settings = {}, templateId) {
  const { jsPDF } = await import("jspdf");
  const template = normalizeTemplate(templateId || settings.invoiceTemplate);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const right = pageWidth - margin;

  const totals = documentTotals(invoice);
  const vatGroups = vatBreakdown(totals.lines);
  const company = settings.companyName || "MyBusinessPro B.V.";
  const numberLabel = invoice.creditOf ? "Credit note" : invoice.type === "purchase" ? "Purchase invoice" : "Invoice";
  const state = { y: 0 };

  const contactLines = [
    settings.street,
    [settings.postalCode, settings.city].filter(Boolean).join(" "),
    settings.email,
    settings.phone,
  ].filter((line) => line && String(line).trim());

  const columns = { qty: 300, price: 385, vat: 465, amount: right };

  function write(text, x, y, { size = 9.5, bold = false, color = INK, align = "left" } = {}) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(String(text), x, y, { align });
  }

  function rule(y, color = RULE, width = 0.6) {
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(width);
    doc.line(margin, y, right, y);
  }

  function drawLogo({ x, y, height, align = "left", framed = false }) {
    if (!settings.logoDataUrl) return 0;
    const aspect = Number(settings.logoAspect) || 3;
    const width = Math.min(height * aspect, height * 5);
    const left = align === "right" ? x - width : x;
    if (framed) {
      doc.setFillColor(WHITE[0], WHITE[1], WHITE[2]);
      doc.roundedRect(left - 6, y - 6, width + 12, height + 12, 5, 5, "F");
    }
    try {
      doc.addImage(settings.logoDataUrl, logoFormat(settings.logoDataUrl), left, y, width, height);
    } catch {
      // An image that cannot be decoded is skipped rather than breaking the document.
    }
    return width;
  }

  function billTo(size = 9.5) {
    write("BILL TO", margin, state.y, { size: 8, bold: true, color: SOFT });
    state.y += 15;
    write(invoice.contactName || "—", margin, state.y, { size: size + 1.5, bold: true });
    state.y += 22;
  }

  function drawHead(style) {
    if (style.headFill) {
      doc.setFillColor(WASH[0], WASH[1], WASH[2]);
      doc.rect(margin - 6, state.y - 9, right - margin + 12, 18, "F");
    }
    const color = style.headFill ? GREY : SOFT;
    write("DESCRIPTION", margin, state.y, { size: 8, bold: true, color });
    write("QTY", columns.qty, state.y, { size: 8, bold: true, color, align: "right" });
    write("PRICE", columns.price, state.y, { size: 8, bold: true, color, align: "right" });
    write("VAT", columns.vat, state.y, { size: 8, bold: true, color, align: "right" });
    write("AMOUNT", columns.amount, state.y, { size: 8, bold: true, color, align: "right" });
    state.y += 8;
    if (!style.headFill) rule(state.y);
    state.y += 14;
  }

  function ensurePage(needed) {
    if (state.y + needed <= pageHeight - 90) return;
    doc.addPage();
    state.y = 64;
  }

  function ensure(needed, style) {
    if (state.y + needed <= pageHeight - 90) return;
    doc.addPage();
    state.y = 64;
    drawHead(style);
  }

  function drawRows(style) {
    drawHead(style);
    totals.lines.forEach((line) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(style.fontSize);
      const description = doc.splitTextToSize(line.description || "—", style.descriptionWidth);
      const lineHeight = style.fontSize + 2.5;
      const rowHeight = Math.max(style.fontSize + style.rowPad + 2, description.length * lineHeight);
      ensure(rowHeight + 6, style);

      description.forEach((text, index) => write(text, margin, state.y + index * lineHeight, { size: style.fontSize }));
      write(formatNumber(line.quantity, 2), columns.qty, state.y, { size: style.fontSize, align: "right" });
      write(formatEUR(line.price, 2), columns.price, state.y, { size: style.fontSize, align: "right" });
      write(VAT_CODES[line.vatCode]?.label || "—", columns.vat, state.y, { size: style.fontSize - 0.5, align: "right" });
      write(formatEUR(line.net, 2), columns.amount, state.y, { size: style.fontSize, bold: true, align: "right" });

      state.y += rowHeight + style.rowPad;
      rule(state.y);
      state.y += style.fontSize + 3;
    });
  }

  function drawTotals({ accentBox = false, band = true, size = 9.5 } = {}) {
    const labelX = right - 227;
    write("Net", labelX, state.y, { size, color: GREY });
    write(formatEUR(totals.net, 2), right, state.y, { size, align: "right" });
    state.y += size + 4.5;

    vatGroups.forEach((group) => {
      write(`VAT ${group.rate}% over ${formatEUR(group.base, 2)}`, labelX, state.y, { size: size - 0.5, color: GREY });
      write(formatEUR(group.vat, 2), right, state.y, { size: size - 0.5, align: "right" });
      state.y += size + 3.5;
    });

    if (band) {
      doc.setFillColor(WASH[0], WASH[1], WASH[2]);
      doc.rect(labelX - 6, state.y - 10, right - labelX + 6, 18, "F");
    }
    write("VAT total (BTW)", labelX, state.y, { size, bold: true });
    write(formatEUR(totals.vat, 2), right, state.y, { size, bold: true, align: "right" });
    state.y += size + 6.5;

    rule(state.y);
    state.y += size + 8;

    if (accentBox) {
      doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
      doc.roundedRect(labelX - 10, state.y - 15, right - labelX + 10, 26, 6, 6, "F");
      write("Total incl. VAT", labelX, state.y, { size: size + 1, bold: true, color: WHITE });
      write(formatEUR(totals.total, 2), right, state.y, { size: size + 2, bold: true, color: WHITE, align: "right" });
      state.y += 26;
      return;
    }
    write("Total incl. VAT", labelX, state.y, { size: size + 2, bold: true });
    write(formatEUR(totals.total, 2), right, state.y, { size: size + 2, bold: true, align: "right" });
    state.y += size + 14;
  }

  function closing() {
    if (invoice.notes) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      const notes = doc.splitTextToSize(invoice.notes, right - margin);
      ensurePage(notes.length * 12 + 12);
      notes.forEach((text) => {
        write(text, margin, state.y, { size: 9, color: GREY });
        state.y += 12;
      });
      state.y += 6;
    }
    if (invoice.dueDate) {
      ensurePage(24);
      write(
        `Please pay ${formatEUR(totals.total, 2)} before ${formatDate(invoice.dueDate)} with reference ${invoice.number}.`,
        margin,
        state.y,
        { size: 9, color: GREY }
      );
      state.y += 12;
    }
  }

  function drawClassic() {
    const style = { headFill: false, fontSize: 9.5, rowPad: 4, descriptionWidth: 220 };
    const logoWidth = drawLogo({ x: margin, y: 52, height: 34 });
    const textX = logoWidth ? margin + logoWidth + 14 : margin;

    write(company, textX, 64, { size: 16, bold: true });
    let headY = 80;
    contactLines.forEach((line) => {
      write(line, textX, headY, { size: 9, color: GREY });
      headY += 12;
    });

    write(numberLabel.toUpperCase(), right, 64, { size: 10, bold: true, color: GREY, align: "right" });
    write(`${numberLabel} ${invoice.number}`, right, 82, { size: 9.5, align: "right" });
    write(`Date ${formatDate(invoice.date)}`, right, 96, { size: 9.5, align: "right" });
    if (invoice.dueDate) write(`Due ${formatDate(invoice.dueDate)}`, right, 110, { size: 9.5, align: "right" });

    state.y = Math.max(headY, invoice.dueDate ? 126 : 112) + 10;
    rule(state.y);
    state.y += 26;

    billTo();
    drawRows(style);
    drawTotals();
    closing();
  }

  function drawBanner() {
    const style = { headFill: true, fontSize: 9.5, rowPad: 4, descriptionWidth: 220 };

    doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
    doc.rect(0, 0, pageWidth, 112, "F");

    const logoWidth = drawLogo({ x: margin, y: 32, height: 38, framed: true });
    const textX = logoWidth ? margin + logoWidth + 22 : margin;
    write(company, textX, 54, { size: 15, bold: true, color: WHITE });
    contactLines.slice(0, 3).forEach((line, index) => {
      write(line, textX, 70 + index * 11, { size: 8.5, color: ON_ACCENT });
    });

    write(numberLabel.toUpperCase(), right, 40, { size: 9, bold: true, color: ON_ACCENT, align: "right" });
    write(invoice.number, right, 60, { size: 13, bold: true, color: WHITE, align: "right" });
    write(`Date ${formatDate(invoice.date)}`, right, 78, { size: 9, color: ON_ACCENT, align: "right" });
    if (invoice.dueDate) write(`Due ${formatDate(invoice.dueDate)}`, right, 92, { size: 9, color: ON_ACCENT, align: "right" });

    state.y = 140;
    billTo();
    drawRows(style);
    drawTotals({ accentBox: true });
    closing();
  }

  function drawCompact() {
    const style = { headFill: false, fontSize: 9, rowPad: 3, descriptionWidth: 240 };
    drawLogo({ x: right, y: 52, height: 26, align: "right" });

    write(company, margin, 62, { size: 12, bold: true });
    if (contactLines.length) write(contactLines.join("  ·  "), margin, 76, { size: 8.5, color: GREY });

    state.y = 96;
    rule(state.y);
    state.y += 18;

    const meta = [
      `${numberLabel} ${invoice.number}`,
      `Date ${formatDate(invoice.date)}`,
      invoice.dueDate ? `Due ${formatDate(invoice.dueDate)}` : null,
    ]
      .filter(Boolean)
      .join("   ·   ");
    write(meta, right, state.y, { size: 8.5, color: GREY, align: "right" });
    write("BILL TO", margin, state.y, { size: 7.5, bold: true, color: SOFT });
    state.y += 13;
    write(invoice.contactName || "—", margin, state.y, { size: 10, bold: true });
    state.y += 18;

    drawRows(style);
    drawTotals({ band: false, size: 9 });
    closing();
  }

  doc.setProperties({ title: `${numberLabel} ${invoice.number}`, creator: company });

  if (template === "banner") drawBanner();
  else if (template === "compact") drawCompact();
  else drawClassic();

  const pages = doc.getNumberOfPages();
  const footerLeft = `${company}  ·  KvK ${settings.kvk || "—"}  ·  VAT ${settings.taxNumber || "—"}`;
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    write(footerLeft, margin, pageHeight - 34, { size: 8, color: SOFT });
    write(`Page ${page} of ${pages}`, right, pageHeight - 34, { size: 8, color: SOFT, align: "right" });
  }

  doc.save(`${invoice.number}.pdf`);
}