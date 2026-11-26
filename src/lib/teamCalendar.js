// Combines approved and pending leave requests with sickness cases into one
// month grid, so availability can be checked per day.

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

export function buildMonth({ leaveRequests, absences, employees, period }) {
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
  for (let index = 0; index < cellCount; index += 1) {
    const date = new Date(first.getTime() + (index - offset) * DAY);
    const iso = isoOf(date);
    cells.push({
      iso,
      day: date.getUTCDate(),
      inMonth: iso >= start && iso <= end,
      weekend: [0, 6].includes(date.getUTCDay()),
      isToday: iso === today,
    });
    days[iso] = inMonth.filter((entry) => entry.start <= iso && entry.end >= iso);
  }

  return { cells, days, entries: inMonth };
}