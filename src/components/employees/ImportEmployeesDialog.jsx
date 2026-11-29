import CsvImportDialog from "@/components/import/CsvImportDialog";
import { useData } from "@/lib/DataContext";
import { employeeCsvTemplate, parseEmployeeCsv } from "@/lib/employeeImport";
import { formatEUR, fullName } from "@/lib/format";

export default function ImportEmployeesDialog({ open, onOpenChange }) {
  const { employees, save, reload, logActivity } = useData();

  const parse = (text) => {
    const parsed = parseEmployeeCsv(text, employees);
    if (parsed.error) return parsed;
    return {
      mapping: parsed.mapping,
      rows: parsed.rows.map((row) => ({
        line: row.line,
        title: fullName(row.employee).trim() || "No name",
        subtitle: [row.employee.functionTitle, row.employee.department, formatEUR(row.employee.grossMonthly, 0)]
          .filter(Boolean)
          .join(" · "),
        state: row.duplicate ? "duplicate" : row.problems.length ? "problem" : "ready",
        note: row.duplicate ? "This person is already in the team" : row.problems[0],
        data: row.employee,
      })),
    };
  };

  const runImport = async (items) => {
    for (const employee of items) await save("employees", employee);
    await logActivity(`${items.length} employee${items.length === 1 ? "" : "s"} imported from a CSV file`, "employee");
    await reload();
  };

  return (
    <CsvImportDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import employees from CSV"
      description="Payroll and contact columns are matched automatically, whatever the headers are called and in English or Dutch. People whose email or full name already exists are skipped."
      templateName="mybusinesspro-employees-template.csv"
      templateCsv={employeeCsvTemplate()}
      parse={parse}
      onImport={runImport}
      itemLabel="employee"
    />
  );
}