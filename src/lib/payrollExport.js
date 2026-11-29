// Bulk export of one month's payroll: a CSV for the spreadsheet and a single PDF report.
import { PAYROLL_REPORT_COLUMNS, buildPayrollReport } from "@/lib/payrollReport";
import { formatDate, formatEUR } from "@/lib/format";

const INK = [42, 50, 68];
const GREY = [109, 120, 140];
const SOFT = [154, 164, 182];
const RULE = [226, 231, 239];
const ACCENT = [76, 99, 210];
const WASH = [242, 245, 250];

const MONEY_KEYS = new Set([
  "gross",
  "pensionEmployee",
  "tax",
  "net",
  "pensionEmployer",
  "socialEmployer",
  "employerCost",
  "holidayAccrual",
]);

export function downloadPayrollCsv(run, employees, settings) {
  const report = buildPayrollReport(run, employees, settings);
  const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  // Semicolons and comma decimals so the file opens straight into Dutch Excel.
  const money = (value) => (Number(value) || 0).toFixed(2).replace(".", ",");
  const value = (row, column) => (MONEY_KEYS.has(column.key) ? money(row[column.key]) : row[column.key] ?? "");

  const rows = [PAYROLL_REPORT_COLUMNS.map((column) => column.label)];
  report.rows.forEach((row) => {
    rows.push(PAYROLL_REPORT_COLUMNS.map((column) => value(row, column)));
  });
  rows.push(
    PAYROLL_REPORT_COLUMNS.map((column, index) => {
      if (index === 0) return "Total";
      return MONEY_KEYS.has(column.key) ? money(report.totals[column.key]) : "";
    })
  );

  const csv = rows.map((row) => row.map(cell).join(";")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `mybusinesspro-payroll-${report.period}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadPayrollPdf(run, employees, settings) {
  const { jsPDF } = await import("jspdf");
  const report = buildPayrollReport(run, employees, settings);
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const right = pageWidth - margin;
  const tableWidth = right - margin;
  const rowHeight = 19;
  const headerHeight = 22;
  const tableBottom = pageHeight - margin - 26;

  const totalWeight = PAYROLL_REPORT_COLUMNS.reduce((sum, column) => sum + column.weight, 0);
  const widths = PAYROLL_REPORT_COLUMNS.map((column) => (column.weight / totalWeight) * tableWidth);
  const lefts = widths.map((_, index) => margin + widths.slice(0, index).reduce((sum, width) => sum + width, 0));

  const write = (text, x, y, { size = 9, bold = false, color = INK, align = "left" } = {}) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(String(text), x, y, { align });
  };

  const drawTableHead = (y) => {
    doc.setFillColor(WASH[0], WASH[1], WASH[2]);
    doc.rect(margin, y, tableWidth, headerHeight, "F");
    PAYROLL_REPORT_COLUMNS.forEach((column, index) => {
      const x = column.align === "right" ? lefts[index] + widths[index] - 5 : lefts[index] + 5;
      write(column.label, x, y + 14, { size: 7.5, bold: true, color: GREY, align: column.align });
    });
    return y + headerHeight;
  };

  const drawPageHeader = () => {
    write(report.company, margin, margin + 12, { size: 15, bold: true });
    write(
      report.isHolidayAllowance ? "Holiday allowance report" : "Payroll report",
      margin,
      margin + 28,
      { size: 10, color: GREY }
    );
    write(report.periodLabel, right, margin + 12, { size: 15, bold: true, align: "right" });
    const meta = [
      `Pay date ${formatDate(report.payDate)}`,
      `${report.employeeCount} ${report.employeeCount === 1 ? "payslip" : "payslips"}`,
      "Amounts in EUR",
    ].join("  ·  ");
    write(meta, right, margin + 28, { size: 8.5, color: GREY, align: "right" });

    doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
    doc.setLineWidth(1.2);
    doc.line(margin, margin + 40, right, margin + 40);
    return margin + 58;
  };

  let y = drawTableHead(drawPageHeader());

  report.rows.forEach((row, rowIndex) => {
    if (y + rowHeight > tableBottom) {
      doc.addPage();
      y = drawTableHead(drawPageHeader());
    }

    if (rowIndex % 2 === 1) {
      doc.setFillColor(250, 251, 253);
      doc.rect(margin, y, tableWidth, rowHeight, "F");
    }

    PAYROLL_REPORT_COLUMNS.forEach((column, index) => {
      const value = row[column.key];
      const text = MONEY_KEYS.has(column.key) ? formatEUR(value, 2) : value;
      const x = column.align === "right" ? lefts[index] + widths[index] - 5 : lefts[index] + 5;
      write(text, x, y + 13, {
        size: column.key === "name" ? 8.5 : 8,
        bold: column.key === "name" || column.key === "net",
        color: column.key === "name" ? INK : GREY,
        align: column.align,
      });
    });

    doc.setDrawColor(RULE[0], RULE[1], RULE[2]);
    doc.setLineWidth(0.5);
    doc.line(margin, y + rowHeight, right, y + rowHeight);
    y += rowHeight;
  });

  if (y + rowHeight + 6 > tableBottom) {
    doc.addPage();
    y = drawTableHead(drawPageHeader());
  }

  doc.setDrawColor(INK[0], INK[1], INK[2]);
  doc.setLineWidth(0.9);
  doc.line(margin, y + 2, right, y + 2);
  PAYROLL_REPORT_COLUMNS.forEach((column, index) => {
    const text =
      index === 0 ? "Total" : MONEY_KEYS.has(column.key) ? formatEUR(report.totals[column.key], 2) : "";
    if (!text) return;
    const x = column.align === "right" ? lefts[index] + widths[index] - 5 : lefts[index] + 5;
    write(text, x, y + 15, { size: 8.5, bold: true, color: INK, align: column.align });
  });

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    write(
      `${report.company} · generated ${formatDate(new Date().toISOString())} · share with your payroll advisor`,
      margin,
      pageHeight - margin + 4,
      { size: 7.5, color: SOFT }
    );
    write(`Page ${page} of ${pages}`, right, pageHeight - margin + 4, { size: 7.5, color: SOFT, align: "right" });
  }

  doc.save(`mybusinesspro-payroll-${report.period}.pdf`);
}