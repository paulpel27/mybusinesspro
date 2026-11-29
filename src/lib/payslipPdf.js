// Builds a professional A4 salary slip (loonstrook) from a payroll run, with
// jsPDF so the same document can be previewed, printed or saved as a file.
import { formatDate, formatEUR, formatMonth } from "@/lib/format";

const INK = [42, 50, 68];
const GREY = [109, 120, 140];
const SOFT = [154, 164, 182];
const RULE = [226, 231, 239];
const HAIRLINE = [237, 240, 246];
const ACCENT = [76, 99, 210];
const WASH = [242, 245, 250];
const WHITE = [255, 255, 255];

function logoFormat(dataUrl) {
  if (dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg")) return "JPEG";
  if (dataUrl.startsWith("data:image/webp")) return "WEBP";
  return "PNG";
}

function maskBsn(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 3 ? `••••••${digits.slice(-3)}` : "—";
}

function contractLabel(value) {
  if (!value) return "—";
  const text = String(value).replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const money = (value) => Math.round((Number(value) || 0) * 100) / 100;

// Cumulative figures for this employee from every run in the same calendar year
// up to and including this period, so the slip shows the year-to-date amounts.
function yearToDate(runs, run, slip) {
  const year = String(run.period || "").slice(0, 4);
  const list = (runs && runs.length ? runs : [run]).filter(
    (item) => String(item.period || "").slice(0, 4) === year && String(item.period) <= String(run.period)
  );
  const totals = { gross: 0, tax: 0, pension: 0, net: 0 };
  list.forEach((item) =>
    (item.payslips || []).forEach((row) => {
      if (slip.employeeId && row.employeeId && row.employeeId !== slip.employeeId) return;
      totals.gross = money(totals.gross + row.gross);
      totals.tax = money(totals.tax + row.tax);
      totals.pension = money(totals.pension + row.pensionEmployee);
      totals.net = money(totals.net + row.net);
    })
  );
  return totals;
}

function drawPayslip(doc, { run, slip, employee, settings = {}, runs }) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const right = pageWidth - margin;
  const company = settings.companyName || "MyBusinessPro B.V.";
  const period = formatMonth(run.period);
  let y = 0;

  const write = (text, x, at, { size = 9.5, bold = false, color = INK, align = "left" } = {}) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(String(text), x, at, { align });
  };

  const rule = (at, color = RULE, width = 0.6) => {
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(width);
    doc.line(margin, at, right, at);
  };

  // Header: company block on the left, slip identification on the right.
  let textX = margin;
  if (settings.logoDataUrl) {
    const height = 30;
    const aspect = Number(settings.logoAspect) || 3;
    const width = Math.min(height * aspect, height * 5);
    try {
      doc.addImage(settings.logoDataUrl, logoFormat(settings.logoDataUrl), margin, 42, width, height);
      textX = margin + width + 12;
    } catch {
      // An image that cannot be decoded is skipped rather than breaking the slip.
    }
  }

  write(company, textX, 56, { size: 14, bold: true });
  const contact = [settings.street, [settings.postalCode, settings.city].filter(Boolean).join(" ")].filter(Boolean);
  contact.forEach((line, index) => write(line, textX, 71 + index * 11, { size: 8.5, color: GREY }));

  write("SALARY SLIP", right, 46, { size: 9, bold: true, color: GREY, align: "right" });
  write(period, right, 65, { size: 15, bold: true, align: "right" });
  write(`Pay date ${formatDate(run.payDate)}`, right, 81, { size: 9, color: GREY, align: "right" });
  if (run.type === "holiday_allowance") {
    write("Holiday allowance payout", right, 95, { size: 9, color: ACCENT, align: "right" });
  }

  y = 108;
  rule(y);
  y += 26;

  // Employee and payment details, two columns.
  const mid = margin + 250;
  const detail = (label, value, x, at) => {
    write(label, x, at, { size: 8, bold: true, color: SOFT });
    write(value || "—", x, at + 13, { size: 9.5 });
  };

  write("EMPLOYEE", margin, y, { size: 8, bold: true, color: SOFT });
  write("PAYMENT DETAILS", mid, y, { size: 8, bold: true, color: SOFT });
  y += 18;
  write(slip.name, margin, y, { size: 12, bold: true });
  y += 24;

  const leftColumn = [
    ["Function", slip.functionTitle || "—"],
    ["Department", slip.department || "—"],
    ["Contract", `${contractLabel(employee?.contractType)} · ${slip.hoursPerWeek || 0} hours per week`],
  ];
  const rightColumn = [
    ["Tax table", employee?.taxTable === "groen" ? "Green table" : "White table"],
    ["IBAN", employee?.iban || "not set"],
    ["BSN", maskBsn(employee?.bsn)],
  ];
  const detailTop = y;
  leftColumn.forEach(([label, value], index) => {
    detail(label, value, margin, detailTop + index * 27);
    detail(rightColumn[index][0], rightColumn[index][1], mid, detailTop + index * 27);
  });
  y = detailTop + leftColumn.length * 27 + 6;

  // Salary components.
  doc.setFillColor(WASH[0], WASH[1], WASH[2]);
  doc.rect(margin - 6, y - 10, right - margin + 12, 18, "F");
  write("COMPONENT", margin, y, { size: 8, bold: true, color: GREY });
  write("CODE", 392, y, { size: 8, bold: true, color: GREY, align: "right" });
  write("AMOUNT", right, y, { size: 8, bold: true, color: GREY, align: "right" });
  y += 22;

  (slip.lines || []).forEach((line) => {
    write(line.description, margin, y, { size: 9.5 });
    write(line.code, 392, y, { size: 8.5, color: SOFT, align: "right" });
    write(formatEUR(line.amount, 2), right, y, { size: 9.5, align: "right" });
    y += 7;
    rule(y, HAIRLINE, 0.5);
    y += 15;
  });

  doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
  doc.roundedRect(margin - 6, y - 11, right - margin + 12, 30, 6, 6, "F");
  write("Net pay", margin + 2, y + 5, { size: 10.5, bold: true, color: WHITE });
  write(formatEUR(slip.net, 2), right - 2, y + 5, { size: 12, bold: true, color: WHITE, align: "right" });
  y += 46;

  // Calculation and employer cost side by side.
  const gap = 16;
  const boxWidth = (right - margin - gap) / 2;
  const boxHeight = 124;

  const box = (x, title, rows) => {
    doc.setFillColor(WASH[0], WASH[1], WASH[2]);
    doc.roundedRect(x, y, boxWidth, boxHeight, 8, 8, "F");
    write(title, x + 14, y + 22, { size: 8, bold: true, color: SOFT });
    let rowY = y + 42;
    rows.forEach(([label, value, strong]) => {
      if (label === null) {
        doc.setDrawColor(RULE[0], RULE[1], RULE[2]);
        doc.setLineWidth(0.6);
        doc.line(x + 14, rowY - 7, x + boxWidth - 14, rowY - 7);
        rowY += 5;
        return;
      }
      write(label, x + 14, rowY, { size: 9, bold: Boolean(strong), color: strong ? INK : GREY });
      write(value, x + boxWidth - 14, rowY, { size: 9, bold: Boolean(strong), color: strong ? INK : INK, align: "right" });
      rowY += 17;
    });
  };

  box(margin, "CALCULATION", [
    ["Gross salary", formatEUR(slip.gross, 2)],
    ["Pension premium (employee)", formatEUR(-slip.pensionEmployee, 2)],
    ["Payroll tax & social insurance", formatEUR(-slip.tax, 2)],
    [null],
    ["Net pay", formatEUR(slip.net, 2), true],
  ]);

  box(margin + boxWidth + gap, "EMPLOYER COSTS", [
    ["Employer pension", formatEUR(slip.pensionEmployer, 2)],
    ["Social premiums", formatEUR(slip.socialEmployer, 2)],
    ["Holiday allowance accrued", formatEUR(slip.holidayAccrual, 2)],
    [null],
    ["Total employer cost", formatEUR(slip.employerCost, 2), true],
  ]);
  y += boxHeight + 16;

  // Year to date, so the slip carries the cumulative amounts the tax office asks for.
  const ytd = yearToDate(runs, run, slip);
  doc.setFillColor(WASH[0], WASH[1], WASH[2]);
  doc.roundedRect(margin, y, right - margin, 64, 8, 8, "F");
  write("YEAR TO DATE", margin + 14, y + 20, { size: 8, bold: true, color: SOFT });
  const columnWidth = (right - margin - 28) / 4;
  [
    ["Gross pay", ytd.gross],
    ["Payroll tax", ytd.tax],
    ["Pension (employee)", ytd.pension],
    ["Net paid", ytd.net],
  ].forEach(([label, value], index) => {
    const x = margin + 14 + index * columnWidth;
    write(label, x, y + 37, { size: 8, color: GREY });
    write(formatEUR(value, 2), x, y + 52, { size: 10.5, bold: true });
  });
  y += 64 + 18;

  write(
    "Calculated with the payroll settings of this workspace. Rates, brackets and premiums can be changed under Settings.",
    margin,
    y,
    { size: 8, color: GREY }
  );
  write(
    "Year to date covers every run in this calendar year up to and including this period.",
    margin,
    y + 12,
    { size: 8, color: GREY }
  );

  write(`${company} · KvK ${settings.kvk || "—"} · VAT ${settings.taxNumber || "—"}`, margin, pageHeight - 34, {
    size: 8,
    color: SOFT,
  });
  write(`Salary slip ${period}`, right, pageHeight - 34, { size: 8, color: SOFT, align: "right" });
}

export async function buildPayslipPdf({ run, slip, employee, settings, runs }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setProperties({
    title: `Salary slip ${run.period} ${slip.name}`,
    creator: settings?.companyName || "MyBusinessPro",
  });
  drawPayslip(doc, { run, slip, employee, settings: settings || {}, runs });
  return doc;
}

// One document with a page per employee, in the order of the payroll run.
export async function buildAllPayslipsPdf({ run, employees = [], settings, runs }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const slips = run.payslips || [];
  doc.setProperties({ title: `Salary slips ${run.period}`, creator: settings?.companyName || "MyBusinessPro" });
  slips.forEach((slip, index) => {
    if (index > 0) doc.addPage();
    drawPayslip(doc, {
      run,
      slip,
      employee: employees.find((item) => item.id === slip.employeeId),
      settings: settings || {},
      runs,
    });
  });
  return doc;
}

export function payslipFileName(run, slip) {
  const name = String(slip.name || "employee")
    .replace(/[^\w\s.-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return `Payslip-${run.period}-${name}.pdf`;
}

export async function downloadPayslipPdf({ run, slip, employee, settings, runs }) {
  const doc = await buildPayslipPdf({ run, slip, employee, settings, runs });
  doc.save(payslipFileName(run, slip));
}

export async function downloadAllPayslipsPdf({ run, employees = [], settings, runs }) {
  const doc = await buildAllPayslipsPdf({ run, employees, settings, runs });
  doc.save(`Payslips-${run.period}.pdf`);
}