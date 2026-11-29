import { formatEUR, formatMonth } from "@/lib/format";

function Change({ value }) {
  if (!value) return <span className="text-[color:var(--neo-ink-soft)]">–</span>;
  const up = value > 0;
  return (
    <span className={`tnum text-[11px] font-semibold ${up ? "text-[color:var(--neo-ok)]" : "text-[color:var(--neo-danger)]"}`}>
      {up ? "+" : "-"}
      {formatEUR(Math.abs(value))}
    </span>
  );
}

export default function SalaryHistoryTable({ rows }) {
  return (
    <div className="overflow-x-auto neo-scroll">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
            <th className="pb-2 text-left font-semibold">Month</th>
            <th className="pb-2 text-right font-semibold">Gross</th>
            <th className="pb-2 text-right font-semibold">Change</th>
            <th className="pb-2 text-right font-semibold">Tax</th>
            <th className="pb-2 text-right font-semibold">Change</th>
            <th className="pb-2 text-right font-semibold">Pension</th>
            <th className="pb-2 text-right font-semibold">Change</th>
            <th className="pb-2 text-right font-semibold">Net</th>
            <th className="pb-2 text-right font-semibold">Change</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.period} className="border-t border-white/60">
              <td className="py-2.5 text-[color:var(--neo-ink)]">{formatMonth(row.period)}</td>
              <td className="py-2.5 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(row.gross)}</td>
              <td className="py-2.5 text-right">
                <Change value={row.changeGross} />
              </td>
              <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.tax)}</td>
              <td className="py-2.5 text-right">
                <Change value={row.changeTax} />
              </td>
              <td className="py-2.5 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.pensionEmployee)}</td>
              <td className="py-2.5 text-right">
                <Change value={row.changePension} />
              </td>
              <td className="py-2.5 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.net)}</td>
              <td className="py-2.5 text-right">
                <Change value={row.changeNet} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
        Pension is the employee's own premium. Changes compare each month with the month before it.
      </p>
    </div>
  );
}