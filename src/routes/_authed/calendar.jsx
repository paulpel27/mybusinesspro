import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Loading from "@/components/neo/Loading";
import MonthGrid from "@/components/calendar/MonthGrid";
import DayDetails from "@/components/calendar/DayDetails";
import { useData } from "@/lib/DataContext";
import { formatMonth } from "@/lib/format";
import { todayIso } from "@/lib/absence";
import { buildMonth } from "@/lib/teamCalendar";

export const Route = createFileRoute("/_authed/calendar")({ component: CalendarPage });

function CalendarPage() {
  const { leaveRequests, absences, employees, ready } = useData();
  const today = todayIso();
  const [period, setPeriod] = useState(() => today.slice(0, 7));
  const [selected, setSelected] = useState(today);

  if (!ready) return <Loading />;

  const { cells, days, entries } = buildMonth({ leaveRequests, absences, employees, period });
  const firstOfMonth = `${period}-01`;
  const selectedIso = days[selected] ? selected : days[today] ? today : firstOfMonth;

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
        description="Absences and leave in one month view. Pick a day to see who is away."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Section className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-heading text-base font-semibold text-[color:var(--neo-ink)]">{formatMonth(period)}</h2>
              <p className="mt-1 text-xs text-[color:var(--neo-ink-soft)]">
                {entries.length} {entries.length === 1 ? "absence or leave request" : "absences and leave requests"}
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

        <Section title="Who is off" description="Selected day">
          <DayDetails iso={selectedIso} entries={days[selectedIso] || []} />
        </Section>
      </div>
    </div>
  );
}