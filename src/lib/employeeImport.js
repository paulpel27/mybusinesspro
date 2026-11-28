// Reads an employee CSV export and turns it into employee records for this
// workspace. Header matching ignores case, spaces and punctuation, and accepts
// the Dutch labels people actually export from their systems.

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

const normalize = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

function detectDelimiter(text) {
  const firstLine = text.split(/\r?\n/).find((line) => line.trim()) || "";
  const options = [";", "\t", ","];
  return options.reduce((best, option) => (firstLine.split(option).length > firstLine.split(best).length ? option : best), ";");
}

function splitRows(text) {
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ""));
}

function parseNumber(value) {
  let text = String(value ?? "")
    .trim()
    .replace(/[^\d.,-]/g, "");
  if (!text) return null;
  const comma = text.lastIndexOf(",");
  const dot = text.lastIndexOf(".");
  if (comma > -1 && dot > -1) {
    text = comma > dot ? text.replace(/\./g, "").replace(",", ".") : text.replace(/,/g, "");
  } else if (comma > -1) {
    const decimals = text.length - comma - 1;
    text = decimals === 3 && /^\d{1,3}(,\d{3})+$/.test(text) ? text.replace(/,/g, "") : text.replace(",", ".");
  } else if (dot > -1 && /^\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, "");
  }
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

function parseDate(value) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const short = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (short) {
    const year = short[3].length === 2 ? `20${short[3]}` : short[3];
    return `${year}-${short[2].padStart(2, "0")}-${short[1].padStart(2, "0")}`;
  }
  return "";
}

/**
 * Parses CSV text into candidate employee rows.
 * Returns { error } or { rows: [{ line, employee, problems, duplicate }] }.
 */
export function parseEmployeeCsv(text, existing = []) {
  const rows = splitRows(String(text || "").replace(/^\uFEFF/, ""));
  if (!rows.length) return { error: "The file is empty." };

  const fields = rows[0].map((cell) => COLUMNS[normalize(cell)] || null);
  const hasFirst = fields.includes("firstName");
  const hasLast = fields.includes("lastName");
  const hasFull = fields.includes("name");
  if (!hasFull && !(hasFirst && hasLast)) {
    return { error: "No name columns found. Start the file with a header row like the template: First name; Last name; …" };
  }

  const seen = existing.map((row) => ({
    email: String(row.email || "").trim().toLowerCase(),
    name: `${normalize(row.firstName)}|${normalize(row.lastName)}`,
  }));

  const parsed = rows.slice(1).map((cells, index) => {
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
      taxTable: TAX_TABLES[normalize(values.taxTable)] || "wit",
      contractType: CONTRACT_TYPES[normalize(values.contractType)] || "permanent",
      contractStart: parseDate(values.contractStart),
      contractEnd: parseDate(values.contractEnd),
      hoursPerWeek: parseNumber(values.hoursPerWeek) ?? 40,
      grossMonthly: parseNumber(values.grossMonthly) ?? 0,
      status: STATUSES[normalize(values.status)] || "active",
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
    const name = `${normalize(employee.firstName)}|${normalize(employee.lastName)}`;
    const hasName = Boolean(employee.firstName.trim() && employee.lastName.trim());
    const duplicate =
      (email && seen.some((row) => row.email === email)) || (hasName && seen.some((row) => row.name === name));
    if (!duplicate) seen.push({ email, name });

    return { line: index + 2, employee, problems, duplicate };
  });

  if (!parsed.length) return { error: "The file has a header but no employee rows." };
  return { rows: parsed };
}

export function downloadEmployeeTemplate() {
  const csv = `${EMPLOYEE_CSV_HEADER}\n${EXAMPLE_ROW}\n`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "mybusiness-employees-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}