import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { BarChart3, HeartPulse, Plus, ShieldAlert } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import AbsenceDialog from "@/components/absence/AbsenceDialog";
import RecoveryDialog from "@/components/absence/RecoveryDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatNumber, formatPercent, fullName, initialsOf } from "@/lib/format";
import { ABSENCE_TYPES, absenceRate, caseDays, employeeSummary, isOpen, poortwachter, todayIso } from "@/lib/absence";

export const Route = createFileRoute("/_authed/absences/")({ component: AbsencesPage });

const FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "recovered", label: "Recovered" },
];

function AbsencesPage() {
  const { absences, employees, ready } = useData();
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [recovering, setRecovering] = useState(null);
  const [filter, setFilter] = useState("all");
  const today = todayIso();
  const year = new Date().getFullYear();

  if (!ready) return <Loading />;

  const active = employees.filter((employee) => employee.status === "active");
  const openCases = absences.filter(isOpen);
  const rate = absenceRate(absences, active.length, `${year}-01-01`, today, today);
  const summary = employeeSummary(absences, employees, year, today);
  const spells = summary.reduce((sum, row) => sum + row.spells, 0);
  const totalDays = summary.reduce((sum, row) => sum + row.days, 0);
  const average = spells ? totalDays / spells : 0;
  const filtered = absences.filter((record) =>
    filter === "all" ? true : filter === "open" ? isOpen(record) : Boolean(record.lastDay)
  );
  const byId = (id) => employees.find((employee) => employee.id === id);

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="People"
        title="Sickness & absence"
        description={`Cases, recovery and absence rate for ${year}. Sickness is tracked here, separate from the leave balance.`}
      >
        <Link to="/absences/report" className="neo-btn px-5 py-3 text-sm font-semibold">
          <BarChart3 className="h-4 w-4" /> Absence report
        </Link>
        <button type="button" onClick={() => setCreateOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Register absence
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Open cases"
          value={openCases.length}
          hint={openCases.length ? "Employees currently absent" : "Nobody is absent"}
          icon={ShieldAlert}
          tone={openCases.length ? "warn" : "ok"}
        />
        <Stat label="Absence rate" value={formatPercent(rate, 1)} hint={`Working days lost in ${year} to date`} icon={HeartPulse} tone={rate > 4 ? "warn" : "ok"} />
        <Stat label="Sick days" value={formatNumber(totalDays, 0)} hint={`${spells} cases this year`} tone="neutral" />
        <Stat label="Average duration" value={`${formatNumber(average, 1)} d`} hint="Per case this year" tone="accent" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Section
          title="Absence cases"
          description="Newest first. A case stays open until recovery is reported."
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
            <EmptyState
              icon={HeartPulse}
              title="No absence cases"
              description="Register a sickness or absence to start tracking duration and the Poortwachter milestones."
              action={
                <button type="button" onClick={() => setCreateOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                  Register absence
                </button>
              }
            />
          ) : (
            <ul className="space-y-2">
              {filtered.map((record) => {
                const employee = byId(record.employeeId);
                const open = isOpen(record);
                const days = caseDays(record, today);
                return (
                  <li key={record.id} className="rounded-2xl px-2 py-2.5 transition-colors hover:bg-white/40">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full neo-inset-sm text-[10px] font-semibold text-[color:var(--neo-ink)]">
                        {initialsOf(employee)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{fullName(employee)}</p>
                        <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                          {ABSENCE_TYPES[record.type] || record.type}
                          {record.cause ? ` · ${record.cause}` : ""} · {record.percentage}% sick
                        </p>
                      </div>
                      <div className="hidden w-36 text-right sm:block">
                        <p className="text-[11px] text-[color:var(--neo-ink)]">
                          {formatDate(record.firstDay, "short")} → {record.lastDay ? formatDate(record.lastDay, "short") : "ongoing"}
                        </p>
                        <p className="text-[10px] text-[color:var(--neo-ink-soft)]">
                          {days} days{record.expectedEnd && open ? ` · expected ${formatDate(record.expectedEnd, "short")}` : ""}
                        </p>
                      </div>
                      <Badge tone={open ? "warn" : "ok"}>{open ? `week ${Math.floor(days / 7)}` : "recovered"}</Badge>
                      <div className="flex gap-1.5">
                        {open ? (
                          <button
                            type="button"
                            onClick={() => setRecovering(record)}
                            className="neo-btn px-3 py-1.5 text-[11px] font-semibold"
                          >
                            Recover
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setEditing(record)}
                          className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Poortwachter milestones" description="Next obligation for every open case.">
          {openCases.length === 0 ? (
            <p className="text-xs leading-relaxed text-[color:var(--neo-ink-soft)]">
              No open cases. Milestones appear here as soon as a sickness case is registered.
            </p>
          ) : (
            <ul className="space-y-3">
              {openCases.map((record) => {
                const info = poortwachter(record, today);
                return (
                  <li key={record.id} className="rounded-xl neo-inset-sm p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-[color:var(--neo-ink)]">{fullName(byId(record.employeeId))}</p>
                      <span className="shrink-0 text-[10px] uppercase tracking-wide text-[color:var(--neo-ink-soft)]">week {info.weeks}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
                      {info.next
                        ? `Next: ${info.next.label} in ${info.daysUntil} day${info.daysUntil === 1 ? "" : "s"} (${formatDate(info.nextDate, "short")})`
                        : "All milestones in the wage payment period have passed."}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#dfe4ee]">
                      <div className="h-full rounded-full bg-[color:var(--neo-accent)]" style={{ width: `${info.progress}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>

      <AbsenceDialog open={createOpen} onOpenChange={setCreateOpen} />
      <AbsenceDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
      <RecoveryDialog
        open={Boolean(recovering)}
        onOpenChange={(value) => setRecovering(value ? recovering : null)}
        record={recovering}
        employee={recovering ? byId(recovering.employeeId) : null}
      />
    </div>
  );
}