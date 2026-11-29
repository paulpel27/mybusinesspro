import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Download, HeartPulse, Repeat, Timer } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { Select } from "@/components/neo/Inputs";
import { useData } from "@/lib/DataContext";
import { formatNumber, formatPercent, fullName } from "@/lib/format";
import {
  ABSENCE_TYPES,
  absenceRate,
  caseDays,
  departmentRates,
  employeeSummary,
  monthlyRates,
  todayIso,
  yearRange,
} from "@/lib/absence";

export const Route = createFileRoute("/_authed/absences/report")({ component: AbsenceReportPage });

function bradfordTone(score) {
  if (score >= 500) return "danger";
  if (score >= 100) return "warn";
  return "neutral";
}

function AbsenceReportPage() {
  const { absences, employees, ready } = useData();
  const currentYear = String(new Date().getFullYear());
  const [year, setYear] = useState(currentYear);
  const today = todayIso();

  if (!ready) return <Loading />;

  const years = [...new Set([...absences.map((record) => String(record.firstDay || "").slice(0, 4)).filter(Boolean), currentYear])]
    .sort()
    .reverse();
  const { start, end } = yearRange(Number(year));
  const effectiveEnd = year === currentYear ? today : end;
  const active = employees.filter((employee) => employee.status === "active");
  const rate = absenceRate(absences, active.length, start, effectiveEnd, today);
  const monthly = monthlyRates(absences, employees, Number(year), today).slice(
    0,
    year === currentYear ? new Date().getMonth() + 1 : 12
  );
  const departments = departmentRates(absences, employees, Number(year), today);
  const summary = employeeSummary(absences, employees, Number(year), today).filter((row) => row.days > 0 || row.open > 0);
  const totalDays = summary.reduce((sum, row) => sum + row.days, 0);
  const spells = summary.reduce((sum, row) => sum + row.spells, 0);
  const average = spells ? totalDays / spells : 0;
  const frequency = active.length ? spells / active.length : 0;
  const maxDepartmentRate = departments.reduce((max, row) => Math.max(max, row.rate), 1);
  const byId = (id) => employees.find((employee) => employee.id === id);

  const exportCsv = () => {
    const rows = [["Employee", "Type", "First day", "Last day", "Days", "Sick %", "Cause"]];
    absences
      .filter((record) => record.firstDay <= effectiveEnd && (record.lastDay || today) >= start)
      .forEach((record) => {
        rows.push([
          fullName(byId(record.employeeId)),
          ABSENCE_TYPES[record.type] || record.type,
          record.firstDay,
          record.lastDay || "open",
          caseDays(record, today),
          record.percentage,
          record.cause || "",
        ]);
      });
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mybusinesspro-absence-${year}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 neo-rise">
      <Link to="/absences" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--neo-accent)]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to absence
      </Link>

      <PageHeader eyebrow="Reporting" title="Absence reporting" description="Absence rate, sickness frequency and per-employee time off for the selected year.">
        <Select value={year} onChange={(event) => setYear(event.target.value)} className="w-32">
          {years.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </Select>
        <button type="button" onClick={exportCsv} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Absence rate"
          value={formatPercent(rate, 1)}
          hint={`Working days lost, target below 4%`}
          icon={HeartPulse}
          tone={rate > 4 ? "warn" : "ok"}
        />
        <Stat label="Sick days" value={formatNumber(totalDays, 0)} hint={`${summary.length} employees with absence`} icon={CalendarDays} tone="neutral" />
        <Stat label="Cases" value={spells} hint={`${formatNumber(frequency, 2)} per employee`} icon={Repeat} tone="accent" />
        <Stat label="Average duration" value={`${formatNumber(average, 1)} d`} hint="Working days per case" icon={Timer} tone="neutral" />
      </div>

      <Section title="Absence rate per month" description="Share of working days lost in each month of the year.">
        {absences.length === 0 ? (
          <EmptyState icon={HeartPulse} title="No absence recorded" description="Register a sickness case to build up the absence report." />
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="rgba(148,163,184,0.3)" strokeDasharray="3 6" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#6d788c" }} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "#9aa4b6" }}
                  tickFormatter={(value) => `${formatNumber(value, 0)}%`}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 14, border: "none", boxShadow: "0 12px 30px rgba(42,50,68,0.16)", fontSize: 12 }}
                  formatter={(value) => [`${formatNumber(value, 2)}%`, "Absence rate"]}
                />
                <ReferenceLine y={4} stroke="#c4832a" strokeDasharray="4 4" label={{ value: "target 4%", position: "insideTopRight", fontSize: 10, fill: "#c4832a" }} />
                <Line type="monotone" dataKey="rate" stroke="#4c63d2" strokeWidth={2.5} dot={{ r: 3, fill: "#4c63d2" }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="By department" description="Absence rate for the year to date.">
          {departments.length === 0 ? (
            <EmptyState title="No departments yet" />
          ) : (
            <ul className="space-y-3">
              {departments.map((row) => (
                <li key={row.name}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[color:var(--neo-ink)]">
                      {row.name} <span className="text-[color:var(--neo-ink-soft)]">· {row.headcount}</span>
                    </span>
                    <span className="font-semibold tnum text-[color:var(--neo-ink-soft)]">{formatPercent(row.rate, 1)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#dfe4ee]">
                    <div
                      className={`h-full rounded-full ${row.rate > 4 ? "bg-[#c4832a]" : "bg-[color:var(--neo-accent)]"}`}
                      style={{ width: `${(row.rate / maxDepartmentRate) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Per employee" description="Sick days, cases and the Bradford factor for the year.">
          {summary.length === 0 ? (
            <EmptyState title="No absence this year" description="Every employee has been at work." />
          ) : (
            <div className="overflow-x-auto neo-scroll">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                    <th className="pb-2 text-left font-semibold">Employee</th>
                    <th className="pb-2 text-right font-semibold">Cases</th>
                    <th className="pb-2 text-right font-semibold">Days</th>
                    <th className="pb-2 text-right font-semibold">Longest</th>
                    <th className="pb-2 text-right font-semibold">Bradford</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.map((row) => (
                    <tr key={row.employee.id} className="border-t border-white/60">
                      <td className="py-2 text-[color:var(--neo-ink)]">
                        <span className="block truncate">{fullName(row.employee)}</span>
                        <span className="text-[10px] text-[color:var(--neo-ink-soft)]">{row.employee.department}</span>
                      </td>
                      <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{row.spells}</td>
                      <td className="py-2 text-right font-semibold tnum text-[color:var(--neo-ink)]">{row.days}</td>
                      <td className="py-2 text-right tnum text-[color:var(--neo-ink-soft)]">{row.longest}</td>
                      <td className="py-2 text-right">
                        <Badge tone={bradfordTone(row.bradford)}>{row.bradford}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[10px] leading-relaxed text-[color:var(--neo-ink-soft)]">
            Bradford factor = cases² × sick days. Higher scores point to frequent short absences that need attention.
          </p>
        </Section>
      </div>
    </div>
  );
}