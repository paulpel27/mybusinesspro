import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Check, Plus, X } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import LeaveDialog from "@/components/leave/LeaveDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatNumber, fullName, initialsOf } from "@/lib/format";
import { LEAVE_TYPES, deductsBalance, leaveBalance } from "@/lib/payroll";

export const Route = createFileRoute("/_authed/leave")({ component: LeavePage });

const FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function LeavePage() {
  const { leaveRequests, employees, settings, save, logActivity, ready } = useData();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const year = new Date().getFullYear();
  const hoursPerDay = Number(settings?.hoursPerDay) || 8;
  const byId = (id) => employees.find((employee) => employee.id === id);

  const decide = async (request, status) => {
    await save("leaveRequests", { ...request, status, decidedAt: new Date().toISOString() });
    await logActivity(`${status === "approved" ? "Approved" : "Rejected"} ${LEAVE_TYPES[request.type].toLowerCase()} for ${fullName(byId(request.employeeId))}`, "leave");
  };

  const filtered = leaveRequests.filter((request) => filter === "all" || request.status === filter);
  const pending = leaveRequests.filter((request) => request.status === "pending");
  const approvedHours = leaveRequests
    .filter((request) => request.status === "approved" && deductsBalance(request.type) && String(request.startDate).startsWith(String(year)))
    .reduce((sum, request) => sum + (Number(request.hours) || 0), 0);
  const balances = employees.map((employee) => ({ employee, balance: leaveBalance(employee, leaveRequests, settings || {}, year) }));
  const remainingDays = balances.reduce((sum, row) => sum + row.balance.remaining / hoursPerDay, 0);

  if (!ready) return <Loading />;

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader eyebrow="People" title="Leave" description={`Requests and balances for ${year}. Approving deducts hours from the vacation balance.`}>
        <button type="button" onClick={() => setOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New request
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Awaiting approval" value={pending.length} hint="Requests that need a decision" icon={CalendarDays} tone={pending.length ? "warn" : "ok"} />
        <Stat label="Days taken" value={formatNumber(approvedHours / hoursPerDay, 1)} hint={`Approved vacation in ${year}`} tone="neutral" />
        <Stat label="Days remaining" value={formatNumber(remainingDays, 1)} hint="Across the whole team" tone="ok" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section
          title="Requests"
          description="Newest first."
          className="lg:col-span-2"
          action={
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setFilter(item.value)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                    filter === item.value ? "neo-inset text-[color:var(--neo-accent)]" : "text-[color:var(--neo-ink-soft)] hover:bg-white/50"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          }
        >
          {filtered.length === 0 ? (
            <EmptyState icon={CalendarDays} title="Nothing here" description="No leave requests match this filter." />
          ) : (
            <ul className="space-y-2">
              {filtered.map((request) => {
                const employee = byId(request.employeeId);
                return (
                  <li key={request.id} className="rounded-2xl px-2 py-2 transition-colors hover:bg-white/40">
                    <div className="flex flex-wrap items-start gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full neo-inset-sm text-[10px] font-semibold text-[color:var(--neo-ink)]">
                        {initialsOf(employee)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{fullName(employee)}</p>
                        <p className="text-[11px] text-[color:var(--neo-ink-soft)]">
                          {LEAVE_TYPES[request.type]} · {formatDate(request.startDate, "short")} – {formatDate(request.endDate, "short")} ·{" "}
                          {formatNumber((Number(request.hours) || 0) / hoursPerDay, 1)} days
                        </p>
                        {request.reason ? <p className="mt-1 text-[11px] italic text-[color:var(--neo-ink-soft)]">“{request.reason}”</p> : null}
                      </div>
                      <Badge tone={STATUS_TONES[request.status] || "neutral"}>{request.status}</Badge>
                      {request.status === "pending" ? (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => decide(request, "approved")}
                            className="neo-btn h-8 w-8 text-[#2f9e7a]"
                            aria-label="Approve request"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => decide(request, "rejected")}
                            className="neo-btn h-8 w-8 text-[color:var(--neo-danger)]"
                            aria-label="Reject request"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Balances" description="Vacation hours per employee.">
          <ul className="space-y-3">
            {balances.map(({ employee, balance }) => (
              <li key={employee.id}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[color:var(--neo-ink)]">{fullName(employee)}</span>
                  <span className="shrink-0 tnum text-[color:var(--neo-ink-soft)]">
                    {formatNumber(balance.remaining / hoursPerDay, 1)} / {formatNumber(balance.entitlement / hoursPerDay, 1)} d
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#dfe4ee]">
                  <div
                    className={`h-full rounded-full ${balance.percent > 85 ? "bg-[#c94f66]" : "bg-[color:var(--neo-accent)]"}`}
                    style={{ width: `${balance.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <LeaveDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}