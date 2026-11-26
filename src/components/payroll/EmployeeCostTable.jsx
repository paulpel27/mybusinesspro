import { formatEUR, formatPercent } from "@/lib/format";

export default function EmployeeCostTable({ rows }) {
  return (
    <div className="overflow-x-auto neo-scroll">
      <table className="w-full min-w-[680px] text-sm">
        <thead>
          <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
            <th className="pb-2 text-left font-semibold">Employee</th>
            <th className="pb-2 text-left font-semibold">Department</th>
            <th className="pb-2 text-right font-semibold">Payslips</th>
            <th className="pb-2 text-right font-semibold">Gross</th>
            <th className="pb-2 text-right font-semibold">Tax</th>
            <th className="pb-2 text-right font-semibold">Net</th>
            <th className="pb-2 text-right font-semibold">Employer cost</th>
            <th className="pb-2 text-right font-semibold">Tax rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-white/60">
              <td className="py-2 pr-3 text-[color:var(--neo-ink)]">{row.name}</td>
              <td className="py-2 pr-3 text-[color:var(--neo-ink-soft)]">{row.department}</td>
              <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{row.payslips}</td>
              <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(row.gross)}</td>
              <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.tax)}</td>
              <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.net)}</td>
              <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.employerCost)}</td>
              <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatPercent(row.taxRate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}