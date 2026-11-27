import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, CircleAlert, Plus, ReceiptText, Users, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/neo/PageHeader";
import Surface from "@/components/neo/Surface";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import Loading from "@/components/neo/Loading";
import EmptyState from "@/components/neo/EmptyState";
import ModulesGrid from "@/components/ModulesGrid";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatMonth, fullName, initialsOf, monthShort } from "@/lib/format";
import { RUN_STATUS_LABELS } from "@/lib/payroll";
import { agingBuckets, isOutstanding, todayIso } from "@/lib/accounting";
import { cashFlowSeries, cashOnHand, payrollCostSeries } from "@/lib/dashboard";
import CashFlowChart from "@/components/dashboard/CashFlowChart";
import OutstandingChart from "@/components/dashboard/OutstandingChart";
import PayrollCostChart from "@/components/dashboard/PayrollCostChart";

export const Route = createFileRoute("/_authed/")({ component: Dashboard });

function Dashboard() {
  const { employees, payrollRuns, leaveRequests, expenses, activity, settings, ledgerAccounts, ledgerEntries, ledgerInvoices, ready } = useData();

  if (!ready) return <Loading label="Opening your workspace…" />;

  const active = employees.filter((employee) => employee.status === "active");
  const grossMonthly = active.reduce((sum, employee) => sum + (employee.grossMonthly || 0), 0);
  const pendingLeave = leaveRequests.filter((request) => request.status === "pending");
  const pendingExpenses = expenses.filter((claim) => claim.status === "submitted");
  const openApprovals = pendingLeave.length + pendingExpenses.length;
  const current = payrollRuns[0] || null;
  const byId = (id) => employees.find((employee) => employee.id === id);
  const chartData = [...payrollRuns]
    .reverse()
    .slice(-6)
    .map((run) => ({ period: run.period, label: monthShort(run.period), cost: run.employerCost }));

  const today = todayIso();
  const cash = cashOnHand(ledgerAccounts, ledgerEntries, today);
  const cashSeries = cashFlowSeries(ledgerEntries, today, 6);
  const monthNet = cashSeries[cashSeries.length - 1]?.net || 0;
  const salesInvoices = ledgerInvoices.filter((invoice) => invoice.type === "sales");
  const outstanding = agingBuckets(salesInvoices, today);
  const openInvoiceCount = salesInvoices.filter(isOutstanding).length;
  const payrollSeries = payrollCostSeries(payrollRuns, 6);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow={settings?.companyName || "MyBusiness"}
        title="Payroll overview"
        description={
          current
            ? `${formatMonth(current.period)} · ${RUN_STATUS_LABELS[current.status] || current.status}. Pay date ${formatDate(current.payDate)}.`
            : "No payroll run yet. Start one to calculate gross to net for your team."
        }
      >
        <Link to="/payroll" className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Start payroll run
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Headcount" value={active.length} hint="Active employees on payroll" icon={Users} />
        <Stat label="Gross monthly" value={formatEUR(grossMonthly)} hint="Before tax, pension and premiums" icon={Wallet} tone="neutral" />
        <Stat
          label="Employer cost"
          value={formatEUR(current?.employerCost || 0)}
          hint={current ? `${formatMonth(current.period)} including premiums` : "Create a run to calculate"}
          icon={ArrowRight}
          tone="ok"
        />
        <Stat
          label="Open approvals"
          value={openApprovals}
          hint="Leave requests and expense claims"
          icon={CircleAlert}
          tone={openApprovals ? "warn" : "ok"}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Section title="Cash flow" description="Money in and out of bank and cash, last six months.">
          <p className="font-heading text-[24px] font-semibold leading-none tnum text-[color:var(--neo-ink)]">{formatEUR(cash)}</p>
          <p className="mt-1.5 text-[11px] text-[color:var(--neo-ink-soft)]">
            Cash on hand today · {formatEUR(monthNet)} net movement this month
          </p>
          <div className="mt-4">
            <CashFlowChart series={cashSeries} />
          </div>
        </Section>

        <Section
          title="Outstanding invoices"
          description="Open sales invoices by age."
          action={<Badge tone={outstanding.overdue > 0 ? "warn" : "ok"}>{openInvoiceCount}</Badge>}
        >
          <p className="font-heading text-[24px] font-semibold leading-none tnum text-[color:var(--neo-ink)]">{formatEUR(outstanding.total)}</p>
          <p className="mt-1.5 text-[11px] text-[color:var(--neo-ink-soft)]">
            {openInvoiceCount === 1 ? "1 open invoice" : `${openInvoiceCount} open invoices`} ·{" "}
            {outstanding.overdue > 0 ? `${formatEUR(outstanding.overdue)} overdue` : "nothing overdue"}
          </p>
          <div className="mt-4">
            <OutstandingChart buckets={outstanding} />
          </div>
        </Section>

        <Section
          title="Monthly payroll cost"
          description="Gross wages plus employer pension and social premiums."
          action={current ? <Badge tone="accent">{formatMonth(current.period)}</Badge> : null}
        >
          <p className="font-heading text-[24px] font-semibold leading-none tnum text-[color:var(--neo-ink)]">
            {formatEUR(current?.employerCost || 0)}
          </p>
          <p className="mt-1.5 text-[11px] text-[color:var(--neo-ink-soft)]">
            {current ? `${current.employeeCount} payslips in the latest run` : "No payroll run yet"}
          </p>
          <div className="mt-4">
            <PayrollCostChart series={payrollSeries} />
          </div>
        </Section>
      </div>

      <Section title="Modules" description="Every part of the workspace, one click away.">
        <ModulesGrid />
      </Section>

      <div className="grid gap-6 xl:grid-cols-3">
        <Section title="Employer cost trend" description="Gross wages plus employer pension and social premiums." className="xl:col-span-2">
          {chartData.length === 0 ? (
            <EmptyState title="No payroll history yet" description="Your first calculated run appears here." />
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 6" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6d788c" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#9aa4b6" }} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
                  <Tooltip
                    cursor={{ fill: "rgba(76,99,210,0.06)" }}
                    contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
                    formatter={(value) => [formatEUR(value), "Employer cost"]}
                  />
                  <Bar dataKey="cost" radius={[8, 8, 4, 4]} maxBarSize={38}>
                    {chartData.map((entry, index) => (
                      <Cell key={entry.period} fill={index === chartData.length - 1 ? "#4c63d2" : "#b9c4e4"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Section>

        <Surface className="flex flex-col p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-semibold text-[color:var(--neo-ink)]">Needs attention</h2>
            <Badge tone={openApprovals ? "warn" : "ok"}>{openApprovals}</Badge>
          </div>
          <div className="mt-4 flex-1 space-y-3">
            {pendingLeave.slice(0, 3).map((request) => (
              <div key={request.id} className="neo-inset-sm p-3">
                <p className="text-xs font-semibold text-[color:var(--neo-ink)]">{fullName(byId(request.employeeId))}</p>
                <p className="mt-1 text-[11px] text-[color:var(--neo-ink-soft)]">
                  {request.type === "special" ? "Special leave" : request.type === "vacation" ? "Vacation" : "Leave"} · {formatDate(request.startDate, "short")} –{" "}
                  {formatDate(request.endDate, "short")}
                </p>
              </div>
            ))}
            {pendingExpenses.slice(0, 3).map((claim) => (
              <div key={claim.id} className="neo-inset-sm p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[color:var(--neo-ink)]">{fullName(byId(claim.employeeId))}</p>
                  <p className="text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(claim.amount, 2)}</p>
                </div>
                <p className="mt-1 truncate text-[11px] text-[color:var(--neo-ink-soft)]">{claim.description}</p>
              </div>
            ))}
            {openApprovals === 0 ? <p className="text-xs text-[color:var(--neo-ink-soft)]">Nothing waiting. The team is up to date.</p> : null}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link to="/leave" className="neo-btn px-3 py-2 text-xs font-semibold">
              <CalendarDays className="h-3.5 w-3.5" /> Leave
            </Link>
            <Link to="/expenses" className="neo-btn px-3 py-2 text-xs font-semibold">
              <ReceiptText className="h-3.5 w-3.5" /> Expenses
            </Link>
          </div>
        </Surface>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Section
          title="Current payroll run"
          description={current ? `${formatMonth(current.period)} · ${current.employeeCount} payslips` : "No run created yet"}
          className="xl:col-span-2"
          action={current ? <Badge tone={STATUS_TONES[current.status] || "neutral"}>{RUN_STATUS_LABELS[current.status] || current.status}</Badge> : null}
        >
          {current ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Gross wages", value: current.gross },
                  { label: "Payroll tax", value: current.tax },
                  { label: "Net paid out", value: current.net },
                ].map((row) => (
                  <div key={row.label} className="neo-inset-sm p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">{row.label}</p>
                    <p className="mt-1.5 font-heading text-lg font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(row.value)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-1">
                {current.payslips.slice(0, 4).map((slip) => (
                  <div key={slip.employeeId} className="flex items-center justify-between gap-3 rounded-2xl px-1 py-1.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full neo-inset-sm text-[10px] font-semibold text-[color:var(--neo-ink)]">
                        {initialsOf(byId(slip.employeeId) || { firstName: slip.name, lastName: "" })}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[color:var(--neo-ink)]">{slip.name}</p>
                        <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">{slip.functionTitle || slip.department}</p>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(slip.net, 2)}</p>
                  </div>
                ))}
              </div>
              <Link to="/payroll/$runId" params={{ runId: current.id }} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--neo-accent)]">
                Open this run <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No payroll run yet"
              description="Create a run for this period to calculate payslips and the wage journal."
              action={
                <Link to="/payroll" className="neo-btn px-4 py-2 text-xs font-semibold">
                  Go to payroll
                </Link>
              }
            />
          )}
        </Section>

        <Section title="Recent activity" description="Everything that happened in this workspace.">
          <ul className="space-y-4">
            {activity.slice(0, 6).map((item) => (
              <li key={item.id} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[color:var(--neo-accent)]/70" />
                <div>
                  <p className="text-xs leading-relaxed text-[color:var(--neo-ink)]">{item.text}</p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-wide text-[color:var(--neo-ink-soft)]">{formatDate(item.at, "short")}</p>
                </div>
              </li>
            ))}
            {activity.length === 0 ? <li className="text-xs text-[color:var(--neo-ink-soft)]">No activity yet.</li> : null}
          </ul>
        </Section>
      </div>
    </div>
  );
}