import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useData } from "@/lib/DataContext";
import { downloadInvoicePdf } from "@/lib/invoicePdf";
import { DEFAULT_TEMPLATE, normalizeTemplate } from "@/lib/invoiceTemplates";
import InvoicePreview from "@/components/sales/InvoicePreview";
import TemplateSelector from "@/components/sales/TemplateSelector";

export default function InvoiceDocument({ open, onOpenChange, invoice }) {
  const { settings, saveSettings } = useData();
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  const savedTemplate = normalizeTemplate(settings?.invoiceTemplate);

  useEffect(() => {
    if (!open) return;
    setStatus("");
    setTemplate(savedTemplate);
  }, [open, invoice?.id, savedTemplate]);

  if (!invoice) return null;

  const downloadPdf = async () => {
    setBusy(true);
    try {
      await downloadInvoicePdf(invoice, settings || {}, template);
    } finally {
      setBusy(false);
    }
  };

  const saveDefault = async () => {
    await saveSettings({ invoiceTemplate: template });
    setStatus("Saved as the default design for every PDF download.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">
            {invoice.creditOf ? "Credit note" : invoice.type === "sales" ? "Sales invoice" : "Purchase invoice"} {invoice.number}
          </DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Pick a layout, preview it and download a print-ready A4 PDF to print or email to the contact.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          <TemplateSelector
            value={template}
            savedValue={savedTemplate}
            onChange={setTemplate}
            onSaveDefault={saveDefault}
            status={status}
          />
        </div>

        <div className="mt-4">
          <InvoicePreview invoice={invoice} settings={settings || {}} template={template} />
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => onOpenChange(false)} className="neo-btn px-5 py-2.5 text-sm font-semibold">
            Close
          </button>
          <button type="button" onClick={downloadPdf} disabled={busy} className="neo-btn neo-btn-accent px-6 py-2.5 text-sm font-semibold">
            <Download className="h-4 w-4" /> {busy ? "Preparing…" : "Download PDF"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}