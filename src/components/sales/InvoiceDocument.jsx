import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { VAT_CODES, documentTotals } from "@/lib/accounting";
import { vatBreakdown } from "@/lib/vat";

export default function InvoiceDocument({ open, onOpenChange, invoice }) {
  const { settings } = useData();
  const documentRef = useRef(null);
  const [busy, setBusy] = useState(false);

  if (!invoice) return null;

  const totals = documentTotals(invoice);
  const vatGroups = vatBreakdown(totals.lines);

  const downloadPdf = async () => {
    if (!documentRef.current) return;
    setBusy(true);
    try {
      const [{ default: JsPDF }, { default: html2canvas }] = await Promise.all([import("jspdf"), import("html2canvas")]);
      const canvas = await html2canvas(documentRef.current, { scale: 2, backgroundColor: "#ffffff" });
      const pdf = new JsPDF({ unit: "pt", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageHeight = (canvas.height * pageWidth) / canvas.width;
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, pageWidth, Math.min(imageHeight, pageHeight));
      pdf.save(`${invoice.number}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="neo-panel neo-scroll max-h-[92dvh] overflow-y-auto border-0 p-6 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">
            {invoice.creditOf ? "Credit note" : invoice.type === "sales" ? "Sales invoice" : "Purchase invoice"} {invoice.number}
          </DialogTitle>
          <DialogDescription className="text-xs text-[color:var(--neo-ink-soft)]">
            Preview the document and download it as a PDF to send to the contact.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 rounded-2xl border border-[color:var(--neo-line)] bg-white p-6 text-[#2a3244]" ref={documentRef}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-heading text-lg font-semibold">{settings?.companyName || "MyBusiness B.V."}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#6d788c]">
                {settings?.street || ""}
                {settings?.street ? <br /> : null}
                {settings?.postalCode || ""} {settings?.city || ""}
                {settings?.city ? <br /> : null}
                {settings?.email || ""}
              </p>
            </div>
            <div className="text-right text-[11px] leading-relaxed text-[#6d788c]">
              <p>KvK {settings?.kvk || "—"}</p>
              <p>VAT {settings?.taxNumber || "—"}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9aa4b6]">Bill to</p>
              <p className="mt-1 text-sm font-semibold">{invoice.contactName}</p>
            </div>
            <div className="text-right text-[11px] leading-relaxed">
              <p>
                <span className="text-[#6d788c]">{invoice.creditOf ? "Credit note" : "Invoice"} </span>
                {invoice.number}
              </p>
              <p>
                <span className="text-[#6d788c]">Date </span>
                {formatDate(invoice.date)}
              </p>
              {invoice.dueDate ? (
                <p>
                  <span className="text-[#6d788c]">Due </span>
                  {formatDate(invoice.dueDate)}
                </p>
              ) : null}
            </div>
          </div>

          <table className="mt-6 w-full text-[11px]">
            <thead>
              <tr className="border-b border-[#e2e7ef] text-left text-[10px] uppercase tracking-[0.1em] text-[#9aa4b6]">
                <th className="pb-2 font-semibold">Description</th>
                <th className="pb-2 text-right font-semibold">Qty</th>
                <th className="pb-2 text-right font-semibold">Price</th>
                <th className="pb-2 text-right font-semibold">VAT</th>
                <th className="pb-2 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {totals.lines.map((line, index) => (
                <tr key={index} className="border-b border-[#eef1f6]">
                  <td className="py-2 pr-2">{line.description || "—"}</td>
                  <td className="py-2 text-right tnum">{formatNumber(line.quantity, 2)}</td>
                  <td className="py-2 text-right tnum">{formatEUR(line.price, 2)}</td>
                  <td className="py-2 text-right">{VAT_CODES[line.vatCode]?.label || "—"}</td>
                  <td className="py-2 text-right font-semibold tnum">{formatEUR(line.net, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 flex justify-end">
            <div className="w-full max-w-[260px] space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-[#6d788c]">Net</span>
                <span className="tnum">{formatEUR(totals.net, 2)}</span>
              </div>
              {vatGroups.map((group) => (
                <div key={group.label} className="flex justify-between">
                  <span className="text-[#6d788c]">
                    VAT {group.rate}% <span className="text-[#9aa4b6]">over {formatEUR(group.base, 2)}</span>
                  </span>
                  <span className="tnum">{formatEUR(group.vat, 2)}</span>
                </div>
              ))}
              <div className="mt-1 flex justify-between rounded-lg bg-[#f2f5fa] px-2 py-1.5 font-semibold text-[#2a3244]">
                <span>VAT total (BTW)</span>
                <span className="tnum">{formatEUR(totals.vat, 2)}</span>
              </div>
              <div className="flex justify-between border-t border-[#e2e7ef] pt-1.5 text-sm font-semibold">
                <span>Total incl. VAT</span>
                <span className="tnum">{formatEUR(totals.total, 2)}</span>
              </div>
            </div>
          </div>

          {invoice.notes ? <p className="mt-5 text-[11px] leading-relaxed text-[#6d788c]">{invoice.notes}</p> : null}
          <p className="mt-3 text-[10px] leading-relaxed text-[#9aa4b6]">
            Please pay {formatEUR(totals.total, 2)} before {formatDate(invoice.dueDate)} with reference {invoice.number}.
          </p>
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