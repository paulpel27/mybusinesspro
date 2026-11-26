import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { useData } from "@/lib/DataContext";
import { formatEUR, formatNumber, formatPercent, fullName, monthShort } from "@/lib/format";
import { EXPENSE_CATEGORIES, leaveBalance } from "@/lib/payroll";

export const Route = createFileRoute("/_authed/reports")({ component: ReportsPage });

const COLORS = ["#4c63d2", "#2f9e7a", "#c4832a", "#8b6fd6", "#c94f66"];

function ReportsPage() {
  const { payrollRuns, employees, leaveRequests, expenses, settings, ready } = useData();
  const year = new Date().getFullYear();
  const hoursPerDay = Number(settings?.hoursPerDay) || 8;

  if (!ready) return <Loading />;

  const chrono = [...payrollRuns].sort((a, b) => a.period.localeCompare(b.period));
  const costData = chrono.map((run) => ({
    label: monthShort(run.period),
    gross: run.gross,
    pension: run.pensionEmployer,
    social: run.socialEmployer,
  }));
  const latest = chrono[chrono.length - 1];

  const composition = latest
    ? [
        { name: "Gross wages", value: latest.gross },
        { name: "Employer pension", value: latest.pensionEmployer },
        { name: "Social premiums", value: latest.socialEmployer },
      ]
    : [];

  const departments = Object.entries(
    employees.reduce((acc, employee) => {
      const key = employee.department || "Unassigned";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {})
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const expenseByCategory = Object.entries(
    expenses.reduce((acc, claim) => {
      acc[claim.category] = (acc[claim.category] || 0) + (Number(claim.amount) || 0);
      return acc;
    }, {})
  )
    .map(([key, value]) => ({ key, label: EXPENSE_CATEGORIES[key] || key, value }))
    .sort((a, b) => b.value - a.value);
  const maxExpense = expenseByCategory.reduce((max, row) => Math.max(max, row.value), 1);

  const balances = employees.map((employee) => ({ employee, balance: leaveBalance(employee, leaveRequests, settings || {}, year) }));
  const totalEntitlement = balances.reduce((sum, row) => sum + row.balance.entitlement, 0);
  const totalUsed = balances.reduce((sum, row) => sum + row.balance.used, 0);
  const ytdCost = payrollRuns.filter((run) => run.period.startsWith(String(year))).reduce((sum, run) => sum + (run.employerCost || 0), 0);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader eyebrow="Administration" title="Reports" description={`Payroll and HR insight for ${year}, calculated from your local workspace.`} />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="neo-panel p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Employer cost {year}</p>
          <p className="mt-2 font-heading text-[26px] font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(ytdCost)}</p>
        </div>
        <div className="neo-panel p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Leave used</p>
          <p className="mt-2 font-heading text-[26px] font-semibold tnum text-[color:var(--neo-ink)]">
            {formatPercent(totalEntitlement ? (totalUsed / totalEntitlement) * 100 : 0)}
          </p>
          <p className="mt-1 text-xs text-[color:var(--neo-ink-soft)]">
            {formatNumber(totalUsed / hoursPerDay, 1)} of {formatNumber(totalEntitlement / hoursPerDay, 1)} days
          </p>
        </div>
        <div className="neo-panel p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">Average employer cost</p>
          <p className="mt-2 font-heading text-[26px] font-semibold tnum text-[color:var(--neo-ink)]">
            {formatEUR(employees.length ? ytdCost / Math.max(1, payrollRuns.filter((r) => r.period.startsWith(String(year))).length) / employees.length : 0)}
          </p>
          <p className="mt-1 text-xs text-[color:var(--neo-ink-soft)]">Per employee per month</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Employer cost build-up" description="Gross wages plus employer premiums per run." className="lg:col-span-2">
          {costData.length === 0 ? (
            <EmptyState title="No payroll yet" description="Create a payroll run to build up reporting." />
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={costData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 6" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6d788c" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#9aa4b6" }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip
                    cursor={{ fill: "rgba(76,99,210,0.06)" }}
                    contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
                    formatter={(value, name) => [formatEUR(value), name]}
                  />
                  <Bar dataKey="gross" name="Gross wages" stackId="cost" fill="#4c63d2" radius={[0, 0, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="pension" name="Pension" stackId="cost" fill="#8b9bea" maxBarSize={40} />
                  <Bar dataKey="social" name="Social premiums" stackId="cost" fill="#c3cdf3" radius={[6, 6, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[color:var(--neo-ink-soft)]">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#4c63d2]" /> Gross wages</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#8b9bea]" /> Employer pension</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#c3cdf3]" /> Social premiums</span>
          </div>
        </Section>

        <Section title="Latest run split" description={latest ? `Payroll ${latest.period}` : "No run yet"}>
          {composition.length === 0 ? (
            <EmptyState title="Nothing to show" />
          ) : (
            <>
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={composition} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={4} stroke="none">
                      {composition.map((entry, index) => (
                        <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
                      formatter={(value) => formatEUR(value)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1.5 text-[11px]">
                {composition.map((row, index) => (
                  <li key={row.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[color:var(--neo-ink-soft)]">
                      <span className="h-2 w-2 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
                      {row.name}
                    </span>
                    <span className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.value)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Headcount by department" description="Active employees.">
          <ul className="space-y-2.5">
            {departments.map((row) => (
              <li key={row.name}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[color:var(--neo-ink)]">{row.name}</span>
                  <span className="font-semibold tnum text-[color:var(--neo-ink-soft)]">{row.value}</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#dfe4ee]">
                  <div
                    className="h-full rounded-full bg-[color:var(--neo-accent)]"
                    style={{ width: `${(row.value / Math.max(...departments.map((d) => d.value), 1)) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Expenses by category" description="All claims in the workspace.">
          {expenseByCategory.length === 0 ? (
            <EmptyState title="No claims yet" />
          ) : (
            <ul className="space-y-2.5">
              {expenseByCategory.map((row) => (
                <li key={row.key}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[color:var(--neo-ink)]">{row.label}</span>
                    <span className="font-semibold tnum text-[color:var(--neo-ink-soft)]">{formatEUR(row.value, 2)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#dfe4ee]">
                    <div className="h-full rounded-full bg-[#2f9e7a]" style={{ width: `${(row.value / maxExpense) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={`Leave balances ${year}`} description="Days remaining per employee.">
          <ul className="space-y-2.5">
            {balances.map(({ employee, balance }) => (
              <li key={employee.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-[color:var(--neo-ink)]">{fullName(employee)}</span>
                <span className="shrink-0 tnum text-[color:var(--neo-ink-soft)]">
                  {formatNumber(balance.remaining / hoursPerDay, 1)} d
                </span>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Section title="Payroll summary" description="One line per run, newest first.">
        <div className="overflow-x-auto neo-scroll">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                <th className="pb-2 text-left font-semibold">Period</th>
                <th className="pb-2 text-right font-semibold">Payslips</th>
                <th className="pb-2 text-right font-semibold">Gross</th>
                <th className="pb-2 text-right font-semibold">Tax</th>
                <th className="pb-2 text-right font-semibold">Net</th>
                <th className="pb-2 text-right font-semibold">Employer cost</th>
              </tr>
            </thead>
            <tbody>
              {[...chrono].reverse().map((run) => (
                <tr key={run.id} className="border-t border-white/60">
                  <td className="py-2 text-[color:var(--neo-ink)]">{run.period}</td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{run.employeeCount}</td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(run.gross)}</td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{formatEUR(run.tax)}</td>
                  <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(run.net)}</td>
                  <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(run.employerCost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}