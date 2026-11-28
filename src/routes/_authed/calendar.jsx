import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Loading from "@/components/neo/Loading";
import MonthGrid from "@/components/calendar/MonthGrid";
import DayDetails from "@/components/calendar/DayDetails";
import MonthPlanning from "@/components/calendar/MonthPlanning";
import { useData } from "@/lib/DataContext";
import { formatMonth } from "@/lib/format";
import { todayIso } from "@/lib/absence";
import { buildMonth } from "@/lib/teamCalendar";
import { holidayIndex } from "@/lib/publicHolidays";

export const Route = createFileRoute("/_authed/calendar")({ component: CalendarPage });

function CalendarPage() {
  const { leaveRequests, absences, employees, ready } = useData();
  const today = todayIso();
  const [period, setPeriod] = useState(() => today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const holidays = useMemo(() => holidayIndex(period), [period]);

  if (!ready) return <Loading />;

  const { cells, days, entries, holidays: monthHolidays, workingDays, absenceDays } = buildMonth({
    leaveRequests,
    absences,
    employees,
    period,
    holidays,
  });
  const firstOfMonth = `${period}-01`;
  const selectedIso = days[selected] ? selected : days[today] ? today : firstOfMonth;
  const headcount = employees.filter((employee) => employee.status === "active").length;
  const busiestDays = cells
    .filter((cell) => cell.inMonth && !cell.weekend && !cell.holiday && cell.away > 0)
    .sort((a, b) => b.away - a.away || a.iso.localeCompare(b.iso))
    .slice(0, 3);

  const shift = (delta) => {
    const [year, month] = period.split("-").map(Number);
    setPeriod(new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0, 7));
  };

  const goToday = () => {
    setPeriod(today.slice(0, 7));
    setSelected(today);
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="People"
        title="Team calendar"
        description="Absences, leave and Dutch public holidays in one month view, to plan staffing and payroll. Pick a day to see who is away."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Section className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-heading text-base font-semibold text-[color:var(--neo-ink)]">{formatMonth(period)}</h2>
              <p className="mt-1 text-xs text-[color:var(--neo-ink-soft)]">
                {entries.length} {entries.length === 1 ? "absence or leave request" : "absences and leave requests"} ·{" "}
                {monthHolidays.length} {monthHolidays.length === 1 ? "public holiday" : "public holidays"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => shift(-1)} className="neo-btn h-9 w-9" aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={goToday} className="neo-btn px-3 py-2 text-xs font-semibold">
                This month
              </button>
              <button type="button" onClick={() => shift(1)} className="neo-btn h-9 w-9" aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <MonthGrid cells={cells} days={days} selected={selectedIso} onSelect={setSelected} />
        </Section>

        <div className="space-y-6">
          <Section title="Who is off" description="Selected day">
            <DayDetails iso={selectedIso} entries={days[selectedIso] || []} holiday={holidays[selectedIso]} />
          </Section>

          <Section title="Month planning" description="Staffing and payroll at a glance">
            <MonthPlanning
              workingDays={workingDays}
              absenceDays={absenceDays}
              headcount={headcount}
              holidays={monthHolidays}
              busiestDays={busiestDays}
              selected={selectedIso}
              onSelect={setSelected}
            />
          </Section>
        </div>
      </div>
    </div>
  );
}