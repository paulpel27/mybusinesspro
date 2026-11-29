import { cn } from "@/lib/utils";
import { VAT_CODES, documentTotals } from "@/lib/accounting";
import { vatBreakdown } from "@/lib/vat";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";

// On-screen preview of the invoice PDF, drawn in the selected layout.
export default function InvoicePreview({ invoice, settings = {}, template = "classic" }) {
  const totals = documentTotals(invoice);
  const vatGroups = vatBreakdown(totals.lines);
  const banner = template === "banner";
  const compact = template === "compact";

  const company = settings.companyName || "MyBusinessPro B.V.";
  const contactLine = [
    [settings.street, [settings.postalCode, settings.city].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    settings.email,
    settings.phone,
  ]
    .filter(Boolean)
    .join("  ·  ");
  const numberLabel = invoice.creditOf ? "Credit note" : invoice.type === "purchase" ? "Purchase invoice" : "Invoice";

  const logo = settings.logoDataUrl ? (
    <img
      src={settings.logoDataUrl}
      alt=""
      className={cn("w-auto shrink-0 object-contain", banner ? "h-8 rounded bg-white p-1" : compact ? "h-6" : "h-9")}
    />
  ) : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-[color:var(--neo-line)] bg-white text-[#2a3244]">
      {banner ? (
        <div className="flex flex-wrap items-start justify-between gap-4 bg-[#4c63d2] px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            {logo}
            <div>
              <p className="font-heading text-base font-semibold">{company}</p>
              {contactLine ? <p className="mt-1 text-[10px] leading-relaxed text-white/80">{contactLine}</p> : null}
            </div>
          </div>
          <div className="text-right text-[10px] leading-relaxed text-white/85">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em]">{numberLabel}</p>
            <p className="mt-0.5 text-sm font-semibold text-white">{invoice.number}</p>
            <p>Date {formatDate(invoice.date)}</p>
            {invoice.dueDate ? <p>Due {formatDate(invoice.dueDate)}</p> : null}
          </div>
        </div>
      ) : null}

      <div className={compact ? "px-5 py-4" : "px-6 py-6"}>
        {banner ? null : (
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {compact ? null : logo}
              <div>
                <p className={cn("font-heading font-semibold", compact ? "text-sm" : "text-lg")}>{company}</p>
                {contactLine ? <p className="mt-1 text-[10.5px] leading-relaxed text-[#6d788c]">{contactLine}</p> : null}
              </div>
            </div>
            {compact ? (
              <div className="flex items-start gap-3">
                {logo}
                <div className="text-right text-[10px] leading-relaxed text-[#6d788c]">
                  <p className="font-semibold text-[#2a3244]">
                    {numberLabel} {invoice.number}
                  </p>
                  <p>Date {formatDate(invoice.date)}</p>
                  {invoice.dueDate ? <p>Due {formatDate(invoice.dueDate)}</p> : null}
                </div>
              </div>
            ) : (
              <div className="text-right text-[11px] leading-relaxed">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9aa4b6]">{numberLabel}</p>
                <p className="mt-1">{invoice.number}</p>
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
            )}
          </div>
        )}

        <div className={compact ? "mb-3" : "mb-4"}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9aa4b6]">Bill to</p>
          <p className={cn("mt-1 font-semibold", compact ? "text-[12px]" : "text-sm")}>{invoice.contactName}</p>
        </div>

        <table className={cn("w-full", compact ? "text-[10px]" : "text-[11px]")}>
          <thead>
            <tr
              className={cn(
                "text-left text-[9.5px] uppercase tracking-[0.1em]",
                banner ? "bg-[#f2f5fa] text-[#6d788c]" : "border-b border-[#e2e7ef] text-[#9aa4b6]"
              )}
            >
              <th className={cn("font-semibold", banner ? "py-1.5 pl-2" : "pb-2")}>Description</th>
              <th className={cn("text-right font-semibold", banner ? "py-1.5" : "pb-2")}>Qty</th>
              <th className={cn("text-right font-semibold", banner ? "py-1.5" : "pb-2")}>Price</th>
              <th className={cn("text-right font-semibold", banner ? "py-1.5" : "pb-2")}>VAT</th>
              <th className={cn("text-right font-semibold", banner ? "py-1.5 pr-2" : "pb-2")}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {totals.lines.map((line, index) => (
              <tr key={index} className="border-b border-[#eef1f6]">
                <td className={cn("pr-2", banner ? "py-1.5 pl-2" : compact ? "py-1.5" : "py-2")}>{line.description || "—"}</td>
                <td className={cn("text-right tnum", compact ? "py-1.5" : "py-2")}>{formatNumber(line.quantity, 2)}</td>
                <td className={cn("text-right tnum", compact ? "py-1.5" : "py-2")}>{formatEUR(line.price, 2)}</td>
                <td className={cn("text-right", compact ? "py-1.5" : "py-2")}>{VAT_CODES[line.vatCode]?.label || "—"}</td>
                <td className={cn("text-right font-semibold tnum", banner ? "py-1.5 pr-2" : compact ? "py-1.5" : "py-2")}>
                  {formatEUR(line.net, 2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className={cn("flex justify-end", compact ? "mt-2" : "mt-4")}>
          <div className={cn("w-full max-w-[260px] space-y-1", compact ? "text-[10px]" : "text-[11px]")}>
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
            {compact ? null : (
              <div className="mt-1 flex justify-between rounded-lg bg-[#f2f5fa] px-2 py-1.5 font-semibold text-[#2a3244]">
                <span>VAT total (BTW)</span>
                <span className="tnum">{formatEUR(totals.vat, 2)}</span>
              </div>
            )}
            {banner ? (
              <div className="mt-1 flex justify-between rounded-lg bg-[#4c63d2] px-2 py-1.5 font-semibold text-white">
                <span>Total incl. VAT</span>
                <span className="tnum">{formatEUR(totals.total, 2)}</span>
              </div>
            ) : (
              <div className="flex justify-between border-t border-[#e2e7ef] pt-1.5 text-sm font-semibold">
                <span>Total incl. VAT</span>
                <span className="tnum">{formatEUR(totals.total, 2)}</span>
              </div>
            )}
          </div>
        </div>

        {invoice.notes ? <p className="mt-4 text-[10.5px] leading-relaxed text-[#6d788c]">{invoice.notes}</p> : null}
        {invoice.dueDate ? (
          <p className="mt-3 text-[10px] leading-relaxed text-[#9aa4b6]">
            Please pay {formatEUR(totals.total, 2)} before {formatDate(invoice.dueDate)} with reference {invoice.number}.
          </p>
        ) : null}
      </div>
    </div>
  );
}