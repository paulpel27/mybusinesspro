import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Badge from "@/components/neo/Badge";
import { downloadCsv } from "@/lib/csv";

const TONES = { ready: "ok", duplicate: "neutral", problem: "danger" };
const LABELS = { ready: "Ready", duplicate: "Already here", problem: "Needs a fix" };

/**
 * Shared CSV import dialog: pick a file, review what will be created, confirm.
 * `parse` returns { error } or { rows: [{ line, title, subtitle, state, note, data }] }
 * and `onImport` receives the data of every ready row.
 */
export default function CsvImportDialog({
  open,
  onOpenChange,
  title,
  description,
  templateName,
  templateCsv,
  parse,
  onImport,
  itemLabel = "record",
}) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState(null);
  const [mapping, setMapping] = useState(null);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFileName("");
    setRows(null);
    setMapping(null);
    setError("");
    setImporting(false);
    if (inputRef.current) inputRef.current.value = "";
  }, [open]);

  const readFile = async (file) => {
    if (!file) return;
    setFileName(file.name);
    setError("");
    setRows(null);
    setMapping(null);
    try {
      const parsed = parse(await file.text());
      if (parsed.error) setError(parsed.error);
      else {
        setRows(parsed.rows);
        setMapping(parsed.mapping || null);
      }
    } catch {
      setError("That file could not be read. Save it as CSV and try again.");
    }
  };

  const ready = rows ? rows.filter((row) => row.state === "ready") : [];
  const duplicates = rows ? rows.filter((row) => row.state === "duplicate").length : 0;
  const invalid = rows ? rows.filter((row) => row.state === "problem").length : 0;

  const runImport = async () => {
    if (!ready.length) return;
    setImporting(true);
    setError("");
    try {
      await onImport(ready.map((row) => row.data));
      onOpenChange(false);
    } catch (e) {
      setError(e?.message || "The import stopped before everything was written.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[90dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{title}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">{description}</DialogDescription>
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
            <button
              type="button"
              onClick={() => downloadCsv(templateName, templateCsv)}
              className="neo-btn px-4 py-2.5 text-sm font-semibold"
            >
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
                <Badge tone="ok">
                  {ready.length} ready
                </Badge>
                {duplicates ? <Badge tone="neutral">{duplicates} already here</Badge> : null}
                {invalid ? <Badge tone="danger">{invalid} with problems</Badge> : null}
              </div>

              {mapping ? (
                <div className="rounded-xl neo-inset-sm px-3 py-2 text-[11px] leading-relaxed text-[color:var(--neo-ink-soft)]">
                  <p>
                    <span className="font-semibold text-[color:var(--neo-ink)]">Columns recognised:</span>{" "}
                    {mapping.mapped.length ? mapping.mapped.join(", ") : "none"}
                  </p>
                  {mapping.ignored.length ? (
                    <p className="mt-1">
                      <span className="font-semibold text-[color:var(--neo-ink)]">Ignored:</span> {mapping.ignored.join(", ")}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <ul className="space-y-1.5">
                {rows.slice(0, 8).map((row, index) => (
                  <li key={`${row.line}-${index}`} className="flex flex-wrap items-center gap-2 rounded-xl px-2 py-1.5">
                    <span className="w-6 shrink-0 text-[10px] tnum text-[color:var(--neo-ink-soft)]">{row.line}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{row.title}</p>
                      {row.subtitle ? <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">{row.subtitle}</p> : null}
                    </div>
                    <Badge tone={TONES[row.state]}>{row.state === "problem" ? row.note || LABELS.problem : LABELS[row.state]}</Badge>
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
              {importing
                ? "Importing…"
                : ready.length
                  ? `Import ${ready.length} ${itemLabel}${ready.length === 1 ? "" : "s"}`
                  : `Import ${itemLabel}s`}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}