import { useEffect, useState } from "react";
import { Download, ExternalLink, Printer } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatMonth } from "@/lib/format";
import { buildPayslipPdf, downloadPayslipPdf } from "@/lib/payslipPdf";

// Shows the actual PDF in the browser before it is downloaded or printed.
export default function PayslipPreviewDialog({ open, onOpenChange, run, slip, employee, settings, runs }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    let created = "";
    setUrl("");
    setError("");
    if (!open || !run || !slip) return undefined;

    buildPayslipPdf({ run, slip, employee, settings, runs })
      .then((doc) => {
        if (!alive) return;
        created = String(doc.output("bloburl"));
        setUrl(created);
      })
      .catch(() => {
        if (alive) setError("The payslip PDF could not be prepared on this device.");
      });

    return () => {
      alive = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [open, run, slip, employee, settings, runs]);

  if (!run || !slip) return null;

  const download = async () => {
    setBusy(true);
    try {
      await downloadPayslipPdf({ run, slip, employee, settings, runs });
    } finally {
      setBusy(false);
    }
  };

  const print = () => {
    if (!url) return;
    const win = window.open(url, "_blank");
    if (!win) {
      setError("Printing was blocked by the browser. Use Download PDF and print it from there.");
      return;
    }
    let printed = false;
    const trigger = () => {
      if (printed) return;
      printed = true;
      try {
        win.focus();
        win.print();
      } catch {
        // The PDF stays open in its own tab, where it can be printed.
      }
    };
    win.addEventListener("load", trigger);
    window.setTimeout(trigger, 1200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-5 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">Payslip {formatMonth(run.period)}</DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            {slip.name} · {settings?.companyName || "MyBusinessPro"} · preview of the PDF
          </DialogDescription>
        </DialogHeader>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={download} disabled={busy} className="neo-btn neo-btn-accent px-4 py-2.5 text-xs font-semibold">
            <Download className="h-3.5 w-3.5" /> {busy ? "Preparing…" : "Download PDF"}
          </button>
          <button type="button" onClick={print} disabled={!url} className="neo-btn px-4 py-2.5 text-xs font-semibold">
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="neo-btn neo-btn-ghost px-3 py-2.5 text-xs font-semibold"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open in a tab
            </a>
          ) : null}
        </div>

        {error ? <p className="mt-3 text-[11px] font-medium text-[color:var(--neo-danger)]">{error}</p> : null}

        {url ? (
          <iframe
            title={`Payslip ${formatMonth(run.period)} ${slip.name}`}
            src={url}
            className="mt-3 h-[62dvh] w-full rounded-2xl border-0 bg-white"
          />
        ) : (
          <div className="mt-3 grid h-[62dvh] place-items-center rounded-2xl neo-inset-sm text-xs text-[color:var(--neo-ink-soft)]">
            Preparing the payslip…
          </div>
        )}

        <p className="mt-3 text-[10px] leading-relaxed text-[color:var(--neo-ink-soft)]">
          On a phone the preview may open in your PDF app instead; the download and print buttons work the same.
        </p>
      </DialogContent>
    </Dialog>
  );
}