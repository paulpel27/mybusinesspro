// Reads an employee CSV export and turns it into employee records for this
// workspace. Header matching ignores case, spaces and punctuation, and accepts
// the Dutch labels people actually export from their systems.
import { normalizeHeader, parseCsvTable, parseDate, parseNumber } from "@/lib/csv";

const COLUMNS = {
  firstname: "firstName",
  voornaam: "firstName",
  givenname: "firstName",
  lastname: "lastName",
  achternaam: "lastName",
  surname: "lastName",
  familyname: "lastName",
  name: "name",
  naam: "name",
  fullname: "name",
  volledigenaam: "name",
  functiontitle: "functionTitle",
  functie: "functionTitle",
  jobtitle: "functionTitle",
  role: "functionTitle",
  position: "functionTitle",
  department: "department",
  afdeling: "department",
  team: "department",
  email: "email",
  emailaddress: "email",
  emailadres: "email",
  phone: "phone",
  telefoon: "phone",
  phonenumber: "phone",
  mobiel: "phone",
  mobile: "phone",
  birthdate: "birthDate",
  dateofbirth: "birthDate",
  geboortedatum: "birthDate",
  dob: "birthDate",
  street: "street",
  straat: "street",
  address: "street",
  adres: "street",
  postalcode: "postalCode",
  postcode: "postalCode",
  zip: "postalCode",
  zipcode: "postalCode",
  city: "city",
  plaats: "city",
  woonplaats: "city",
  town: "city",
  bsn: "bsn",
  burgerservicenummer: "bsn",
  iban: "iban",
  bankaccount: "iban",
  rekeningnummer: "iban",
  taxtable: "taxTable",
  loonheffingstabel: "taxTable",
  loonheffing: "taxTable",
  contracttype: "contractType",
  contract: "contractType",
  contractstart: "contractStart",
  startdate: "contractStart",
  indienst: "contractStart",
  datumindienst: "contractStart",
  contractend: "contractEnd",
  enddate: "contractEnd",
  eindecontract: "contractEnd",
  hoursperweek: "hoursPerWeek",
  hours: "hoursPerWeek",
  uren: "hoursPerWeek",
  contracturen: "hoursPerWeek",
  weeklyhours: "hoursPerWeek",
  grossmonthly: "grossMonthly",
  grossmonthlysalary: "grossMonthly",
  grosssalary: "grossMonthly",
  salary: "grossMonthly",
  monthlysalary: "grossMonthly",
  salaris: "grossMonthly",
  brutoloon: "grossMonthly",
  brutomaandsalaris: "grossMonthly",
  status: "status",
  cao: "cao",
  caonaam: "cao",
  collectiveagreement: "cao",
  costcenter: "costCenter",
  kostenplaats: "costCenter",
  manager: "manager",
  reportsto: "manager",
  leidinggevende: "manager",
};

// Anything a payroll or HR system might call a column, tried in order when no
// exact name above matches. Headers are compared with case, spaces and
// punctuation stripped, so "Gross monthly salary (EUR)" finds the salary too.
const PATTERNS = [
  { field: "firstName", words: ["voornaam", "firstname", "givenname", "roepnaam", "first"] },
  { field: "lastName", words: ["achternaam", "lastname", "surname", "familyname", "tussenvoegsel", "last"] },
  { field: "email", words: ["email", "mailadres", "mail"] },
  { field: "birthDate", words: ["geboorte", "birth", "dob"] },
  { field: "iban", words: ["iban", "rekeningnummer", "bankrekening", "bankaccount", "bank"] },
  { field: "bsn", words: ["bsn", "burgerservicenummer", "sofinummer"] },
  { field: "taxTable", words: ["loonheffing", "loonbelasting", "taxtable", "heffingstabel", "tabel"] },
  { field: "contractType", words: ["contracttype", "contractvorm", "soortcontract", "typeofcontract"] },
  { field: "contractStart", words: ["contractstart", "startdatum", "startdate", "indienst", "aanvang", "start"] },
  { field: "contractEnd", words: ["contractend", "einddatum", "enddate", "einde", "end"] },
  { field: "functionTitle", words: ["functie", "jobtitle", "job", "position", "role", "titel"] },
  { field: "department", words: ["afdeling", "department", "team", "groep"] },
  { field: "hoursPerWeek", words: ["uren", "uur", "hours", "hour", "weekuren", "contracturen"] },
  { field: "grossMonthly", words: ["salaris", "brutoloon", "bruto", "loon", "salary", "wage", "grosspay"] },
  { field: "phone", words: ["telefoon", "phone", "mobiel", "mobile", "gsm"] },
  { field: "postalCode", words: ["postcode", "postalcode", "zip"] },
  { field: "city", words: ["plaats", "city", "town", "gemeente"] },
  { field: "street", words: ["straat", "street", "adres", "address"] },
  { field: "costCenter", words: ["kostenplaats", "costcenter"] },
  { field: "manager", words: ["manager", "leidinggevende", "reportsto", "chef"] },
  { field: "cao", words: ["cao"] },
  { field: "status", words: ["status", "actief"] },
  { field: "name", words: ["naam", "name"] },
];

// Columns that must never be mapped: an hourly rate is not a monthly salary.
const NEVER = ["uurloon", "hourly", "netto", "nettoloon", "nettosalaris", "personeelsnummer", "employeenumber"];

function resolveField(cell) {
  const header = normalizeHeader(cell);
  if (!header) return null;
  if (COLUMNS[header]) return COLUMNS[header];
  if (NEVER.some((word) => header.includes(word))) return null;
  const match = PATTERNS.find((row) => row.words.some((word) => header.includes(word)));
  return match ? match.field : null;
}

const TAX_TABLES = {
  wit: "wit",
  white: "wit",
  groen: "groen",
  green: "groen",
  bijzonder: "bijzonder",
  speciaal: "bijzonder",
  special: "bijzonder",
  eenmalig: "bijzonder",
};

const CONTRACT_TYPES = {
  permanent: "permanent",
  vast: "permanent",
  onbepaald: "permanent",
  vastcontract: "permanent",
  temporary: "temporary",
  tijdelijk: "temporary",
  bepaald: "temporary",
  tijdelijkcontract: "temporary",
  flexible: "flexible",
  flexibel: "flexible",
  flex: "flexible",
  oproep: "flexible",
  oproepkracht: "flexible",
};

const STATUSES = {
  active: "active",
  actief: "active",
  indienst: "active",
  inactive: "inactive",
  inactief: "inactive",
  uitdienst: "inactive",
};

export const EMPLOYEE_CSV_HEADER =
  "First name;Last name;Job title;Department;Email;Phone;Date of birth;Street;Postal code;City;BSN;IBAN;Tax table;Contract type;Contract start;Contract end;Hours per week;Gross monthly salary;Status;CAO;Cost center;Reports to";

const EXAMPLE_ROW =
  "Sanne;de Vries;HR Manager;People;sanne.devries@example.nl;+31 6 12 34 56 78;1989-04-12;Keizersgracht 241;1016 EA;Amsterdam;123456789;NL02ABNA0123456789;wit;permanent;2024-01-01;;40;5200;active;CAO Metalektro;CC-100;Directie";

export function employeeCsvTemplate() {
  return `${EMPLOYEE_CSV_HEADER}\n${EXAMPLE_ROW}\n`;
}

/**
 * Parses CSV text into candidate employee rows.
 * Returns { error } or { rows: [{ line, employee, problems, duplicate }] }.
 */
export function parseEmployeeCsv(text, existing = []) {
  const table = parseCsvTable(text);
  if (!table.length) return { error: "The file is empty." };

  const fields = table[0].map((cell) => resolveField(cell));
  const mapping = {
    mapped: table[0].filter((cell, index) => fields[index]).map((cell) => cell.trim()),
    ignored: table[0].filter((cell, index) => !fields[index] && cell.trim()).map((cell) => cell.trim()),
  };
  const hasFirst = fields.includes("firstName");
  const hasLast = fields.includes("lastName");
  const hasFull = fields.includes("name");
  if (!hasFull && !(hasFirst && hasLast)) {
    return { error: "No name columns found. Start the file with a header row like the template: First name; Last name; …" };
  }

  const seen = existing.map((row) => ({
    email: String(row.email || "").trim().toLowerCase(),
    name: `${String(row.firstName || "").trim().toLowerCase()}|${String(row.lastName || "").trim().toLowerCase()}`,
  }));

  const parsed = table.slice(1).map((cells, index) => {
    const values = {};
    fields.forEach((field, position) => {
      if (field) values[field] = String(cells[position] ?? "").trim();
    });

    if (!values.firstName && !values.lastName && values.name) {
      const parts = values.name.split(/\s+/).filter(Boolean);
      values.lastName = parts.length > 1 ? parts[parts.length - 1] : "";
      values.firstName = parts.slice(0, -1).join(" ");
    }

    const employee = {
      firstName: values.firstName || "",
      lastName: values.lastName || "",
      functionTitle: values.functionTitle || "",
      department: values.department || "",
      email: values.email || "",
      phone: values.phone || "",
      birthDate: parseDate(values.birthDate),
      street: values.street || "",
      postalCode: values.postalCode || "",
      city: values.city || "",
      bsn: values.bsn || "",
      iban: values.iban || "",
      taxTable: TAX_TABLES[values.taxTable?.toLowerCase().replace(/[^a-z]/g, "")] || "wit",
      contractType: CONTRACT_TYPES[values.contractType?.toLowerCase().replace(/[^a-z]/g, "")] || "permanent",
      contractStart: parseDate(values.contractStart),
      contractEnd: parseDate(values.contractEnd),
      hoursPerWeek: parseNumber(values.hoursPerWeek) ?? 40,
      grossMonthly: parseNumber(values.grossMonthly) ?? 0,
      status: STATUSES[values.status?.toLowerCase().replace(/[^a-z]/g, "")] || "active",
      cao: values.cao || "",
      costCenter: values.costCenter || "",
      manager: values.manager || "",
    };

    const problems = [];
    if (!employee.firstName.trim()) problems.push("first name missing");
    if (!employee.lastName.trim()) problems.push("last name missing");
    if (values.birthDate && !employee.birthDate) problems.push("date of birth not recognised");
    if (values.contractStart && !employee.contractStart) problems.push("contract start not recognised");

    const email = employee.email.toLowerCase();
    const name = `${employee.firstName.trim().toLowerCase()}|${employee.lastName.trim().toLowerCase()}`;
    const hasName = Boolean(employee.firstName.trim() && employee.lastName.trim());
    const duplicate =
      (email && seen.some((row) => row.email === email)) || (hasName && seen.some((row) => row.name === name));
    if (!duplicate) seen.push({ email, name });

    return { line: index + 2, employee, problems, duplicate };
  });

  if (!parsed.length) return { error: "The file has a header but no employee rows." };
  return { rows: parsed, mapping };
}