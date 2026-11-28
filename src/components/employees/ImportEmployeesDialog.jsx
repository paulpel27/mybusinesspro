import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Badge from "@/components/neo/Badge";
import { useData } from "@/lib/DataContext";
import { downloadEmployeeTemplate, parseEmployeeCsv } from "@/lib/employeeImport";
import { formatEUR, fullName } from "@/lib/format";

export default function ImportEmployeesDialog({ open, onOpenChange }) {
  const { employees, save, reload, logActivity } = useData();
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFileName("");
    setRows(null);
    setError("");
    setImporting(false);
    if (inputRef.current) inputRef.current.value = "";
  }, [open]);

  const readFile = async (file) => {
    if (!file) return;
    setFileName(file.name);
    setError("");
    setRows(null);
    try {
      const parsed = parseEmployeeCsv(await file.text(), employees);
      if (parsed.error) setError(parsed.error);
      else setRows(parsed.rows);
    } catch {
      setError("That file could not be read. Save it as CSV and try again.");
    }
  };

  const ready = rows ? rows.filter((row) => !row.duplicate && row.problems.length === 0) : [];
  const duplicates = rows ? rows.filter((row) => row.duplicate).length : 0;
  const invalid = rows ? rows.filter((row) => !row.duplicate && row.problems.length > 0).length : 0;

  const runImport = async () => {
    if (!ready.length) return;
    setImporting(true);
    try {
      for (const row of ready) await save("employees", row.employee);
      await logActivity(`${ready.length} employee${ready.length === 1 ? "" : "s"} imported from ${fileName || "a CSV file"}`, "employee");
      await reload();
      onOpenChange(false);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[90dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Import employees from CSV</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Columns are matched by their header name, so order does not matter. Existing employees are skipped when the email or
            the full name already exists.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="neo-btn neo-btn-accent cursor-pointer px-4 py-2.5 text-sm font-semibold">
              <Upload className="h-4 w-4" /> Choose CSV file
              <input
                ref={inputRef}
                type="file"
                accept=".csv,.txt,text/csv"
                className="sr-only"
                onChange={(event) => readFile(event.target.files?.[0])}
              />
            </label>
            <button type="button" onClick={downloadEmployeeTemplate} className="neo-btn px-4 py-2.5 text-sm font-semibold">
              <Download className="h-4 w-4" /> Download template
            </button>
            {fileName ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                <FileSpreadsheet className="h-3.5 w-3.5" /> {fileName}
              </span>
            ) : null}
          </div>

          {error ? <p className="text-xs font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

          {rows ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="ok">{ready.length} ready</Badge>
                {duplicates ? <Badge tone="neutral">{duplicates} already here</Badge> : null}
                {invalid ? <Badge tone="danger">{invalid} with problems</Badge> : null}
              </div>

              <ul className="space-y-1.5">
                {rows.slice(0, 8).map((row) => (
                  <li key={row.line} className="flex flex-wrap items-center gap-2 rounded-xl px-2 py-1.5">
                    <span className="w-6 shrink-0 text-[10px] tnum text-[color:var(--neo-ink-soft)]">{row.line}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">
                        {fullName(row.employee).trim() || "No name"}
                      </p>
                      <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                        {[row.employee.functionTitle, row.employee.department, formatEUR(row.employee.grossMonthly, 0)]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {row.duplicate ? (
                      <Badge tone="neutral">Already here</Badge>
                    ) : row.problems.length ? (
                      <Badge tone="danger">{row.problems[0]}</Badge>
                    ) : (
                      <Badge tone="ok">Ready</Badge>
                    )}
                  </li>
                ))}
              </ul>
              {rows.length > 8 ? (
                <p className="text-[11px] text-[color:var(--neo-ink-soft)]">and {rows.length - 8} more rows</p>
              ) : null}
            </>
          ) : null}

          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button
              type="button"
              onClick={runImport}
              disabled={!ready.length || importing}
              className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold"
            >
              {importing ? "Importing…" : ready.length ? `Import ${ready.length} employee${ready.length === 1 ? "" : "s"}` : "Import employees"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}