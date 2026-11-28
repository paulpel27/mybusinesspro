// Combines approved and pending leave requests with sickness cases and public
// holidays into one month grid, so availability and payroll can be planned per day.

import { ABSENCE_TYPES, monthRange, todayIso } from "@/lib/absence";
import { LEAVE_TYPES } from "@/lib/payroll";
import { fullName, initialsOf } from "@/lib/format";

const DAY = 86400000;

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function isoOf(date) {
  return date.toISOString().slice(0, 10);
}

function toneFor(kind, status) {
  if (kind === "absence") return status === "open" ? "danger" : "neutral";
  if (status === "approved") return "ok";
  if (status === "pending") return "warn";
  return "neutral";
}

export function buildMonth({ leaveRequests, absences, employees, period, holidays = {} }) {
  const { start, end } = monthRange(period);
  const first = new Date(`${start}T00:00:00Z`);
  const offset = (first.getUTCDay() + 6) % 7; // Monday first
  const lastDate = new Date(`${end}T00:00:00Z`).getUTCDate();
  const cellCount = Math.ceil((offset + lastDate) / 7) * 7;
  const today = todayIso();
  const byId = new Map(employees.map((employee) => [employee.id, employee]));

  const entries = [];

  leaveRequests.forEach((request) => {
    if (!request.startDate) return;
    entries.push({
      id: `leave-${request.id}`,
      kind: "leave",
      employee: byId.get(request.employeeId),
      label: LEAVE_TYPES[request.type] || request.type || "Leave",
      start: request.startDate,
      end: request.endDate || request.startDate,
      status: request.status,
    });
  });

  absences.forEach((record) => {
    if (!record.firstDay) return;
    entries.push({
      id: `absence-${record.id}`,
      kind: "absence",
      employee: byId.get(record.employeeId),
      label: ABSENCE_TYPES[record.type] || record.type || "Absence",
      start: record.firstDay,
      end: record.lastDay || record.expectedEnd || today,
      status: record.lastDay ? "recovered" : "open",
    });
  });

  const inMonth = entries
    .filter((entry) => entry.start <= end && entry.end >= start)
    .map((entry) => ({
      ...entry,
      name: fullName(entry.employee),
      initials: initialsOf(entry.employee),
      tone: toneFor(entry.kind, entry.status),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const days = {};
  const cells = [];
  let workingDays = 0;
  let absenceDays = 0;
  let busiest = null;

  for (let index = 0; index < cellCount; index += 1) {
    const date = new Date(first.getTime() + (index - offset) * DAY);
    const iso = isoOf(date);
    const inPeriod = iso >= start && iso <= end;
    const weekend = [0, 6].includes(date.getUTCDay());
    const holiday = holidays[iso] || null;
    const away = inPeriod ? inMonth.filter((entry) => entry.start <= iso && entry.end >= iso) : [];
    days[iso] = away;

    if (inPeriod && !weekend && !holiday) {
      workingDays += 1;
      absenceDays += away.length;
      if (away.length > 0 && (!busiest || away.length > busiest.count)) {
        busiest = { iso, count: away.length };
      }
    }

    cells.push({
      iso,
      day: date.getUTCDate(),
      inMonth: inPeriod,
      weekend,
      holiday,
      away: away.length,
      isToday: iso === today,
    });
  }

  const monthHolidays = Object.keys(holidays)
    .filter((date) => date >= start && date <= end)
    .sort()
    .map((date) => ({ date, name: holidays[date] }));

  return { cells, days, entries: inMonth, holidays: monthHolidays, workingDays, absenceDays, busiest };
}