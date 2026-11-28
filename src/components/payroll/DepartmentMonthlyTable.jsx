import { formatEUR, formatNumber } from "@/lib/format";
import { departmentColor } from "@/components/payroll/DepartmentTrendChart";

export default function DepartmentMonthlyTable({ months, departments, metric }) {
  return (
    <div className="overflow-x-auto neo-scroll">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
            <th className="pb-2 text-left font-semibold">Month</th>
            {departments.map((department, index) => (
              <th key={department.name} className="pb-2 text-right font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: departmentColor(index) }} />
                  {department.name}
                </span>
              </th>
            ))}
            <th className="pb-2 text-right font-semibold">Total</th>
          </tr>
        </thead>
        <tbody>
          {months.map((month) => {
            const total = departments.reduce(
              (sum, department) => sum + (month.byDepartment[department.name]?.[metric] || 0),
              0
            );
            return (
              <tr key={month.period} className="border-t border-white/60">
                <td className="py-2 text-[color:var(--neo-ink)]">{month.period}</td>
                {departments.map((department) => {
                  const value = month.byDepartment[department.name]?.[metric];
                  return (
                    <td key={department.name} className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">
                      {value ? formatEUR(value) : "–"}
                    </td>
                  );
                })}
                <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-3 text-[11px] text-[color:var(--neo-ink-soft)]">
        {formatNumber(months.length)} {months.length === 1 ? "payroll month" : "payroll months"} in this selection.
      </p>
    </div>
  );
}