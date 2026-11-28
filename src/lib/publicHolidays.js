// Dutch public holidays, computed per year so the calendar needs no stored
// reference data. Koningsdag moves to the Saturday before when 27 April falls
// on a Sunday; Easter drives Paasdag, Hemelvaartsdag and Pinksterdag.

const DAY = 86400000;

function iso(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, days) {
  return new Date(date.getTime() + days * DAY);
}

function easterSunday(year) {
  // Meeus/Jones/Butcher Gregorian algorithm.
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

export function holidaysForYear(year) {
  const easter = easterSunday(year);
  const kings = new Date(Date.UTC(year, 3, 27));
  const kingsDay = kings.getUTCDay() === 0 ? new Date(Date.UTC(year, 3, 26)) : kings;
  return [
    { date: `${year}-01-01`, name: "Nieuwjaarsdag" },
    { date: iso(easter), name: "Eerste Paasdag" },
    { date: iso(addDays(easter, 1)), name: "Tweede Paasdag" },
    { date: iso(kingsDay), name: "Koningsdag" },
    { date: `${year}-05-05`, name: "Bevrijdingsdag" },
    { date: iso(addDays(easter, 39)), name: "Hemelvaartsdag" },
    { date: iso(addDays(easter, 49)), name: "Eerste Pinksterdag" },
    { date: iso(addDays(easter, 50)), name: "Tweede Pinksterdag" },
    { date: `${year}-12-25`, name: "Eerste Kerstdag" },
    { date: `${year}-12-26`, name: "Tweede Kerstdag" },
  ].sort((a, b) => a.date.localeCompare(b.date));
}

// Date → name lookup covering the previous, current and next year, so a month
// grid that spills over into a neighbouring year still shows its holidays.
export function holidayIndex(period) {
  const year = Number(period.slice(0, 4));
  const index = {};
  [year - 1, year, year + 1].forEach((value) => {
    holidaysForYear(value).forEach((holiday) => {
      index[holiday.date] = holiday.name;
    });
  });
  return index;
}

export function holidaysInMonth(period) {
  return holidaysForYear(Number(period.slice(0, 4))).filter((holiday) => holiday.date.startsWith(period));
}