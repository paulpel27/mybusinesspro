import { buildPayslipPdf, payslipFileName } from "@/lib/payslipPdf";
import { createZip, saveZip } from "@/lib/zip";

const safeName = (value) =>
  String(value || "employee")
    .replace(/[^\w\s.-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

// Builds one PDF per payslip of the given employees (across every payroll run)
// and downloads them together as a ZIP archive. Returns the number of files.
export async function downloadPayslipsZip({ employees = [], runs = [], settings }) {
  const selected = new Set(employees.map((employee) => employee.id));
  const ordered = [...runs].sort((a, b) => String(a.period).localeCompare(String(b.period)));
  const used = new Set();
  const files = [];

  for (const run of ordered) {
    for (const slip of run.payslips || []) {
      if (!selected.has(slip.employeeId)) continue;
      const employee = employees.find((item) => item.id === slip.employeeId);
      const doc = await buildPayslipPdf({ run, slip, employee, settings, runs: ordered });

      let name = payslipFileName(run, slip);
      let counter = 2;
      while (used.has(name)) {
        name = payslipFileName(run, slip).replace(/\.pdf$/, `-${counter}.pdf`);
        counter += 1;
      }
      used.add(name);
      files.push({ name, data: new Uint8Array(doc.output("arraybuffer")) });
    }
  }

  if (!files.length) return 0;

  const stamp = safeName(new Date().toISOString().slice(0, 10));
  saveZip(createZip(files), `Payslips-${stamp}.zip`);
  return files.length;
}