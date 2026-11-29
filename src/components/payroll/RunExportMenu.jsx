import { useState } from "react";
import { ChevronDown, Download, FileSpreadsheet, FileText } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadPayrollCsv, downloadPayrollPdf } from "@/lib/payrollExport";
import { downloadAllPayslipsPdf } from "@/lib/payslipPdf";
import { formatMonth } from "@/lib/format";

export default function RunExportMenu({ run, employees, settings, runs }) {
  const [busy, setBusy] = useState(false);

  const exportPdf = async () => {
    setBusy(true);
    try {
      await downloadPayrollPdf(run, employees, settings);
    } finally {
      setBusy(false);
    }
  };

  const exportPayslips = async () => {
    setBusy(true);
    try {
      await downloadAllPayslipsPdf({ run, employees, settings, runs });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" disabled={busy} className="neo-btn px-4 py-3 text-xs font-semibold">
          <Download className="h-3.5 w-3.5" /> {busy ? "Preparing…" : "Export report"}
          <ChevronDown className="h-3 w-3" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="neo-panel-sm w-60 border-0 p-1.5">
        <DropdownMenuLabel className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">
          {formatMonth(run.period)} · {run.employeeCount} {run.employeeCount === 1 ? "payslip" : "payslips"}
        </DropdownMenuLabel>
        <DropdownMenuItem onClick={exportPdf} disabled={busy} className="gap-2 rounded-xl px-2 py-2 text-xs">
          <FileText className="h-3.5 w-3.5 text-[color:var(--neo-accent)]" /> PDF report
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportPayslips} disabled={busy} className="gap-2 rounded-xl px-2 py-2 text-xs">
          <FileText className="h-3.5 w-3.5 text-[color:var(--neo-ink-soft)]" /> All payslips (one PDF)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => downloadPayrollCsv(run, employees, settings)} className="gap-2 rounded-xl px-2 py-2 text-xs">
          <FileSpreadsheet className="h-3.5 w-3.5 text-[color:var(--neo-ok)]" /> CSV for Excel
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}