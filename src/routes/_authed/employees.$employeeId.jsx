import { useState } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Mail, Pencil, Phone, Trash2 } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Surface from "@/components/neo/Surface";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import EmployeeDialog from "@/components/employees/EmployeeDialog";
import PayslipPreviewDialog from "@/components/payroll/PayslipPreviewDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatMonth, formatNumber, fullName, initialsOf } from "@/lib/format";
import { LEAVE_TYPES, leaveBalance } from "@/lib/payroll";

export const Route = createFileRoute("/_authed/employees/$employeeId")({ component: EmployeeDetail });

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/50 py-2 last:border-0">
      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">{label}</span>
      <span className="max-w-[62%] text-right text-sm text-[color:var(--neo-ink)]">{value || "—"}</span>
    </div>
  );
}

function EmployeeDetail() {
  const { employeeId } = Route.useParams();
  const { employees, payrollRuns, leaveRequests, expenses, settings, ready, removeRecord, logActivity } = useData();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [slipOpen, setSlipOpen] = useState(false);
  const [selectedSlip, setSelectedSlip] = useState(null);

  if (!ready) return <Loading />;
  const employee = employees.find((item) => item.id === employeeId);
  if (!employee) {
    return (
      <div className="space-y-6">
        <Link to="/employees" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--neo-accent)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to employees
        </Link>
        <Section>
          <EmptyState title="Employee not found" description="This record no longer exists in your local workspace." />
        </Section>
      </div>
    );
  }

  const year = new Date().getFullYear();
  const balance = leaveBalance(employee, leaveRequests, settings || {}, year);
  const hoursPerDay = Number(settings?.hoursPerDay) || 8;
  const employeeRequests = leaveRequests.filter((request) => request.employeeId === employee.id);
  const employeeExpenses = expenses.filter((claim) => claim.employeeId === employee.id);
  const payslips = payrollRuns
    .flatMap((run) => run.payslips.filter((slip) => slip.employeeId === employee.id).map((slip) => ({ run, slip })))
    .sort((a, b) => b.run.period.localeCompare(a.run.period))
    .slice(0, 8);

  const remove = async () => {
    if (typeof window !== "undefined" && !window.confirm(`Delete ${fullName(employee)}? Payslips and requests stay in history.`)) return;
    await removeRecord("employees", employee.id);
    await logActivity(`${fullName(employee)} removed from the payroll`, "employee");
    navigate({ to: "/employees" });
  };

  return (
    <div className="space-y-6 neo-rise">
      <Link to="/employees" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--neo-accent)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to employees
      </Link>

      <Surface className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl neo-inset text-lg font-semibold text-[color:var(--neo-ink)]">
              {initialsOf(employee)}
            </span>
            <div className="min-w-0">
              <h1 className="font-heading text-2xl font-semibold text-[color:var(--neo-ink)]">{fullName(employee)}</h1>
              <p className="mt-1 text-sm text-[color:var(--neo-ink-soft)]">
                {employee.functionTitle || "—"} · {employee.department || "—"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={STATUS_TONES[employee.status] || "neutral"}>{employee.status}</Badge>
                <Badge tone="accent">{employee.contractType}</Badge>
                <Badge tone="neutral">{formatNumber(employee.hoursPerWeek, 0)} h/week</Badge>
                <Badge tone="neutral">{formatEUR(employee.grossMonthly)} gross</Badge>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditOpen(true)} className="neo-btn px-4 py-2.5 text-xs font-semibold">
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
            <button type="button" onClick={remove} className="neo-btn px-4 py-2.5 text-xs font-semibold text-[color:var(--neo-danger)]">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        </div>
        <div className="mt-5 grid gap-2 text-xs text-[color:var(--neo-ink-soft)] sm:grid-cols-2">
          <p className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5" /> {employee.email || "No email"}
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5" /> {employee.phone || "No phone"}
          </p>
        </div>
      </Surface>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Personal details" description="Master data used on the payslip and in payroll tax filings.">
            <div className="grid gap-x-8 sm:grid-cols-2">
              <DetailRow label="Date of birth" value={formatDate(employee.birthDate)} />
              <DetailRow label="BSN" value={employee.bsn} />
              <DetailRow label="Address" value={[employee.street, employee.postalCode, employee.city].filter(Boolean).join(", ")} />
              <DetailRow label="Country" value={settings?.country || "Netherlands"} />
              <DetailRow label="IBAN" value={employee.iban} />
              <DetailRow label="Tax table" value={employee.taxTable === "groen" ? "Green table" : employee.taxTable === "bijzonder" ? "Special rate" : "White table"} />
            </div>
          </Section>

          <Section title="Employment" description="Contract, cost center and reporting line.">
            <div className="grid gap-x-8 sm:grid-cols-2">
              <DetailRow label="Contract start" value={formatDate(employee.contractStart)} />
              <DetailRow label="Contract end" value={employee.contractEnd ? formatDate(employee.contractEnd) : "Indefinite"} />
              <DetailRow label="Collective agreement" value={employee.cao} />
              <DetailRow label="Cost center" value={employee.costCenter} />
              <DetailRow label="Reports to" value={employee.manager} />
              <DetailRow label="Gross monthly" value={formatEUR(employee.grossMonthly, 2)} />
            </div>
          </Section>

          <Section title="Payslips" description="Most recent calculated payslips.">
            {payslips.length === 0 ? (
              <EmptyState title="No payslips yet" description="Create a payroll run to generate payslips for this employee." />
            ) : (
              <ul className="space-y-1.5">
                {payslips.map(({ run, slip }) => (
                  <li key={`${run.id}-${slip.employeeId}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlip({ run, slip });
                        setSlipOpen(true);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-white/50"
                    >
                      <div>
                        <p className="text-sm font-medium text-[color:var(--neo-ink)]">{formatMonth(run.period)}</p>
                        <p className="text-[11px] text-[color:var(--neo-ink-soft)]">
                          {run.type === "holiday_allowance" ? "Holiday allowance" : "Regular payroll"} · {run.status}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(slip.net, 2)}</p>
                        <p className="text-[10px] text-[color:var(--neo-ink-soft)]">net</p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title={`Leave ${year}`} description="Vacation balance in hours and days.">
            <div className="rounded-2xl neo-inset-sm p-4">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">Remaining</p>
                  <p className="mt-1 font-heading text-2xl font-semibold tnum text-[color:var(--neo-ink)]">
                    {formatNumber(balance.remaining / hoursPerDay, 1)} <span className="text-xs font-medium text-[color:var(--neo-ink-soft)]">days</span>
                  </p>
                </div>
                <p className="text-[11px] text-[color:var(--neo-ink-soft)]">{formatNumber(balance.remaining, 1)} h</p>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#dfe4ee]">
                <div className="h-full rounded-full bg-[color:var(--neo-accent)] transition-all" style={{ width: `${balance.percent}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-[color:var(--neo-ink-soft)]">
                <span>{formatNumber(balance.used / hoursPerDay, 1)} used</span>
                <span>{formatNumber(balance.entitlement / hoursPerDay, 1)} entitled</span>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {employeeRequests.slice(0, 4).map((request) => (
                <li key={request.id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate text-[color:var(--neo-ink)]">{LEAVE_TYPES[request.type]}</p>
                    <p className="text-[10px] text-[color:var(--neo-ink-soft)]">
                      {formatDate(request.startDate, "short")} – {formatDate(request.endDate, "short")}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONES[request.status] || "neutral"}>{request.status}</Badge>
                </li>
              ))}
              {employeeRequests.length === 0 ? <li className="text-xs text-[color:var(--neo-ink-soft)]">No leave requests yet.</li> : null}
            </ul>
            <Link to="/leave" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--neo-accent)]">
              <CalendarDays className="h-3.5 w-3.5" /> Leave overview
            </Link>
          </Section>

          <Section title="Expenses" description="Claims submitted by this employee.">
            {employeeExpenses.length === 0 ? (
              <p className="text-xs text-[color:var(--neo-ink-soft)]">No claims submitted.</p>
            ) : (
              <ul className="space-y-2">
                {employeeExpenses.slice(0, 5).map((claim) => (
                  <li key={claim.id} className="flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate text-[color:var(--neo-ink)]">{claim.description}</p>
                      <p className="text-[10px] text-[color:var(--neo-ink-soft)]">{formatDate(claim.date, "short")}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(claim.amount, 2)}</p>
                      <Badge tone={STATUS_TONES[claim.status] || "neutral"}>{claim.status}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <EmployeeDialog open={editOpen} onOpenChange={setEditOpen} employee={employee} />
      <PayslipPreviewDialog
        open={slipOpen}
        onOpenChange={setSlipOpen}
        run={selectedSlip?.run}
        slip={selectedSlip?.slip}
        employee={employee}
        settings={settings}
        runs={payrollRuns}
      />
    </div>
  );
}