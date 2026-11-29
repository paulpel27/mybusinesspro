// Monthly wage tax and social security declaration, laid out in the fields of
// the Dutch wage tax return (loonaangifte) and downloaded as a CSV.

import { downloadCsv } from "@/lib/csv";
import { monthShort } from "@/lib/format";
import { round2 } from "@/lib/payroll";
import { payrollReport } from "@/lib/payrollReports";

export const DECLARATION_COLUMNS = [
  { key: "period", label: "Aangifteperiode" },
  { key: "taxNumber", label: "Loonheffingennummer" },
  { key: "kvk", label: "KvK-nummer" },
  { key: "name", label: "Werknemer" },
  { key: "bsn", label: "BSN" },
  { key: "gross", label: "Brutoloon" },
  { key: "tax", label: "Loonheffing" },
  { key: "social", label: "Sociale premies werkgever" },
  { key: "pensionEmployee", label: "Pensioen werknemer" },
  { key: "pensionEmployer", label: "Pensioen werkgever" },
  { key: "net", label: "Nettoloon" },
  { key: "employerCost", label: "Werkgeverskosten" },
];

const MONEY_KEYS = new Set([
  "gross",
  "tax",
  "social",
  "pensionEmployee",
  "pensionEmployer",
  "net",
  "employerCost",
]);

function money(value) {
  return (Number(value) || 0).toFixed(2).replace(".", ",");
}

function periodRuns(runs, year) {
  return runs
    .filter((run) => String(run.period || "").startsWith(String(year)))
    .sort((a, b) => String(a.period).localeCompare(String(b.period)));
}

// One line per employee per month, with the employer numbers repeated so every
// row stands on its own when the file is checked or imported.
export function declarationLines(runs, employees, settings, year) {
  const byId = new Map((employees || []).map((employee) => [employee.id, employee]));
  const taxNumber = settings?.taxNumber || "";
  const kvk = settings?.kvk || "";
  const rows = [];

  periodRuns(runs, year).forEach((run) => {
    (run.payslips || []).forEach((slip) => {
      rows.push({
        period: run.period,
        taxNumber,
        kvk,
        name: slip.name,
        bsn: byId.get(slip.employeeId)?.bsn || "",
        gross: round2(slip.gross || 0),
        tax: round2(slip.tax || 0),
        social: round2(slip.socialEmployer || 0),
        pensionEmployee: round2(slip.pensionEmployee || 0),
        pensionEmployer: round2(slip.pensionEmployer || 0),
        net: round2(slip.net || 0),
        employerCost: round2(slip.employerCost || 0),
      });
    });
  });

  return rows;
}

export function wageTaxDeclaration(runs, employees, settings, year) {
  const report = payrollReport(runs, year);
  return {
    year,
    employer: { name: settings?.companyName || "", taxNumber: settings?.taxNumber || "", kvk: settings?.kvk || "" },
    rows: declarationLines(runs, employees, settings, year),
    months: report.months,
    totals: report.totals,
  };
}

export function downloadWageTaxCsv(runs, employees, settings, year) {
  const { rows, months, totals } = wageTaxDeclaration(runs, employees, settings, year);
  const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const line = (values) => values.map(cell).join(";");
  const valueOf = (source, column) => (MONEY_KEYS.has(column.key) ? money(source[column.key]) : source[column.key] ?? "");

  const lines = [line(DECLARATION_COLUMNS.map((column) => column.label))];

  months.forEach((month) => {
    rows
      .filter((row) => row.period === month.period)
      .forEach((row) => lines.push(line(DECLARATION_COLUMNS.map((column) => valueOf(row, column)))));
    lines.push(
      line(
        DECLARATION_COLUMNS.map((column) => {
          if (column.key === "period") return month.period;
          if (column.key === "name") return `Totaal ${monthShort(month.period)}`;
          return valueOf(month, column);
        })
      )
    );
  });

  lines.push(
    line(
      DECLARATION_COLUMNS.map((column) => {
        if (column.key === "period") return String(year);
        if (column.key === "name") return `Totaal ${year}`;
        return valueOf(totals, column);
      })
    )
  );

  const slug = (settings?.companyName || "mybusinesspro")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  downloadCsv(`loonaangifte-${year}-${slug}.csv`, lines.join("\n"));
}