// Sickness and absence tracking: case duration, absence rate, frequency and
// the Poortwachter milestones of the Dutch wage payment obligation.

import { monthShort } from "@/lib/format";

const DAY = 86400000;

export const ABSENCE_TYPES = {
  sick: "Sickness",
  accident: "Work accident",
  long_term: "Long-term illness",
  care: "Care for family",
  pregnancy: "Pregnancy related",
};

export const MILESTONES = [
  { day: 42, label: "Problem analysis" },
  { day: 56, label: "Plan of action" },
  { day: 294, label: "First-year report to UWV" },
  { day: 616, label: "WIA application" },
  { day: 728, label: "End of wage payment" },
];

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function parseDate(iso) {
  return new Date(`${iso}T00:00:00Z`);
}

export function isoFrom(date) {
  return date.toISOString().slice(0, 10);
}

export function daysInclusive(startIso, endIso) {
  if (!startIso) return 0;
  const start = parseDate(startIso);
  const end = parseDate(endIso || startIso);
  const diff = Math.round((end - start) / DAY);
  return diff >= 0 ? diff + 1 : 0;
}

export function workingDaysInclusive(startIso, endIso) {
  if (!startIso) return 0;
  const start = parseDate(startIso);
  const end = parseDate(endIso || startIso);
  if (end < start) return 0;
  let count = 0;
  for (let cursor = start.getTime(); cursor <= end.getTime(); cursor += DAY) {
    const weekday = new Date(cursor).getUTCDay();
    if (weekday !== 0 && weekday !== 6) count += 1;
  }
  return count;
}

export function caseEnd(record, today = todayIso()) {
  return record.lastDay || today;
}

export function caseDays(record, today = todayIso()) {
  return daysInclusive(record.firstDay, caseEnd(record, today));
}

export function isOpen(record) {
  return !record.lastDay;
}

export function overlapWorkingDays(record, startIso, endIso, today = todayIso()) {
  const from = record.firstDay > startIso ? record.firstDay : startIso;
  const end = caseEnd(record, today);
  const to = end < endIso ? end : endIso;
  if (!from || !to || to < from) return 0;
  return workingDaysInclusive(from, to);
}

export function monthRange(period) {
  const [year, month] = period.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { start: isoFrom(start), end: isoFrom(end) };
}

export function yearRange(year) {
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

export function activeHeadcount(employees) {
  return employees.filter((employee) => employee.status === "active").length;
}

export function absenceRate(records, headcount, startIso, endIso, today = todayIso()) {
  const available = workingDaysInclusive(startIso, endIso) * Math.max(headcount, 0);
  if (!available) return 0;
  const lost = records.reduce((sum, record) => sum + overlapWorkingDays(record, startIso, endIso, today), 0);
  return Math.min(100, (lost / available) * 100);
}

export function monthlyRates(records, employees, year, today = todayIso()) {
  const headcount = activeHeadcount(employees);
  return Array.from({ length: 12 }, (_, index) => {
    const period = `${year}-${String(index + 1).padStart(2, "0")}`;
    const { start, end } = monthRange(period);
    return { period, label: monthShort(period), rate: absenceRate(records, headcount, start, end, today) };
  });
}

export function departmentRates(records, employees, year, today = todayIso()) {
  const { start, end } = yearRange(year);
  const groups = new Map();
  employees.forEach((employee) => {
    const key = employee.department || "Unassigned";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(employee);
  });
  return [...groups.entries()]
    .map(([name, members]) => {
      const ids = new Set(members.map((member) => member.id));
      const own = records.filter((record) => ids.has(record.employeeId));
      return { name, headcount: members.length, rate: absenceRate(own, members.length, start, end, today) };
    })
    .sort((a, b) => b.rate - a.rate);
}

export function employeeSummary(records, employees, year, today = todayIso()) {
  const { start, end } = yearRange(year);
  return employees
    .map((employee) => {
      const own = records.filter((record) => record.employeeId === employee.id);
      const inYear = own.filter((record) => record.firstDay <= end && caseEnd(record, today) >= start);
      const days = inYear.reduce((sum, record) => sum + overlapWorkingDays(record, start, end, today), 0);
      const spells = inYear.length;
      const longest = inYear.reduce((max, record) => Math.max(max, caseDays(record, today)), 0);
      return { employee, spells, days, longest, bradford: spells * spells * days, open: own.filter(isOpen).length };
    })
    .sort((a, b) => b.days - a.days || b.spells - a.spells);
}

export function poortwachter(record, today = todayIso()) {
  const days = caseDays(record, today);
  const next = MILESTONES.find((milestone) => milestone.day > days) || null;
  const nextDate = next ? isoFrom(new Date(parseDate(record.firstDay).getTime() + (next.day - 1) * DAY)) : null;
  return {
    days,
    weeks: Math.floor(days / 7),
    next,
    nextDate,
    daysUntil: next ? next.day - days : 0,
    progress: Math.min(100, Math.round((days / MILESTONES[MILESTONES.length - 1].day) * 100)),
  };
}