import { CircleAlert, Download, FileSpreadsheet } from "lucide-react";
import Section from "@/components/neo/Section";
import EmptyState from "@/components/neo/EmptyState";
import { formatEUR, formatMonth } from "@/lib/format";
import { downloadWageTaxCsv } from "@/lib/wageTaxExport";

function Amount({ value, bold }) {
  return (
    <td className={`py-2 text-right tnum ${bold ? "font-semibold" : ""} text-[color:var(--neo-ink)]`}>
      {formatEUR(value)}
    </td>
  );
}

export default function TaxDeclarationCard({ runs, employees, settings, year, report }) {
  const hasData = report.months.length > 0;
  const missingTaxNumber = !settings?.taxNumber;

  return (
    <Section
      title="Wage tax & social security declaration"
      description={`Monthly wage tax, social premiums and pension per payroll month, in the fields of the wage tax return (loonaangifte) for ${year}.`}
      action={
        <button
          type="button"
          onClick={() => downloadWageTaxCsv(runs, employees, settings, year)}
          disabled={!hasData}
          className="neo-btn neo-btn-accent px-4 py-3 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" /> Download declaration (CSV)
        </button>
      }
    >
      {hasData ? (
        <>
          <div className="neo-scroll overflow-x-auto">
            <table className="w-full min-w-[560px] text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                  <th className="pb-2 text-left font-semibold">Period</th>
                  <th className="pb-2 text-right font-semibold">Gross wages</th>
                  <th className="pb-2 text-right font-semibold">Wage tax</th>
                  <th className="pb-2 text-right font-semibold">Social premiums</th>
                  <th className="pb-2 text-right font-semibold">Pension</th>
                  <th className="pb-2 text-right font-semibold">Net paid</th>
                </tr>
              </thead>
              <tbody>
                {report.months.map((month) => (
                  <tr key={month.period} className="border-t border-[color:var(--neo-line)]">
                    <td className="py-2 text-left font-medium text-[color:var(--neo-ink)]">{formatMonth(month.period)}</td>
                    <Amount value={month.gross} />
                    <Amount value={month.tax} />
                    <Amount value={month.social} />
                    <Amount value={month.pensionEmployee + month.pensionEmployer} />
                    <Amount value={month.net} />
                  </tr>
                ))}
                <tr className="border-t-2 border-[color:var(--neo-line)]">
                  <td className="py-2 text-left font-semibold text-[color:var(--neo-ink)]">Total {year}</td>
                  <Amount value={report.totals.gross} bold />
                  <Amount value={report.totals.tax} bold />
                  <Amount value={report.totals.social} bold />
                  <Amount value={report.totals.pensionEmployee + report.totals.pensionEmployer} bold />
                  <Amount value={report.totals.net} bold />
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
            <FileSpreadsheet className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            The file holds one row per employee per month with your payroll tax number and KvK number, a total row per
            month and a year total. Amounts use Dutch decimal commas with semicolon separators, so it opens directly in
            Excel.
          </p>

          {missingTaxNumber ? (
            <p className="mt-2 flex items-start gap-2 text-[11px] leading-relaxed text-[color:var(--neo-warn)]">
              <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Add your payroll tax number in Settings, so the declaration carries your loonheffingennummer.
            </p>
          ) : null}
        </>
      ) : (
        <EmptyState
          icon={FileSpreadsheet}
          title={`No payroll in ${year}`}
          description="Calculate a payroll run to build the wage tax declaration for this year."
        />
      )}
    </Section>
  );
}