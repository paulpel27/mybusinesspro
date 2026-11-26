import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ClipboardList, FilePlus2, Plus, Trash2 } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import QuoteDialog from "@/components/sales/QuoteDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR } from "@/lib/format";
import { todayIso } from "@/lib/accounting";
import {
  QUOTE_STATUSES,
  QUOTE_STATUS_TONES,
  acceptedUninvoiced,
  quoteInvoicePayload,
  quoteStats,
  quoteTotals,
} from "@/lib/sales";

export const Route = createFileRoute("/_authed/sales/quotations")({ component: QuotationsPage });

const FILTERS = [
  { value: "all", label: "All" },
  { value: "toinvoice", label: "To invoice" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "invoiced", label: "Invoiced" },
];

function QuotationsPage() {
  const { quotations, ledgerInvoices, ready, save, removeRecord, logActivity } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const today = todayIso();

  if (!ready) return <Loading />;

  const stats = quoteStats(quotations);
  const accepted = quotations.filter((quote) => quote.status === "accepted");
  const toInvoice = acceptedUninvoiced(quotations);
  const filtered = quotations.filter((quote) => {
    if (filter === "all") return true;
    if (filter === "toinvoice") return quote.status === "accepted";
    return quote.status === filter;
  });

  const setStatus = async (quote, status) => {
    await save("quotations", { ...quote, status });
    await logActivity(`Quotation ${quote.number} marked as ${status}`, "sales");
  };

  const convert = async (quote) => {
    const invoice = await save("ledgerInvoices", quoteInvoicePayload(quote, ledgerInvoices, today));
    await save("quotations", { ...quote, status: "invoiced", invoiceId: invoice.id, acceptedAt: today });
    await logActivity(`Quotation ${quote.number} accepted, invoice ${invoice.number} created`, "sales");
  };

  const convertAll = async () => {
    const list = acceptedUninvoiced(quotations);
    if (!list.length) return;
    setBusy(true);
    try {
      const created = [];
      for (const quote of list) {
        const invoice = await save("ledgerInvoices", quoteInvoicePayload(quote, [...ledgerInvoices, ...created], today));
        created.push(invoice);
        await save("quotations", { ...quote, status: "invoiced", invoiceId: invoice.id, acceptedAt: today });
      }
      await logActivity(`${created.length} accepted quotation(s) invoiced: ${created.map((invoice) => invoice.number).join(", ")}`, "sales");
    } finally {
      setBusy(false);
    }
  };

  const removeQuote = async (quote) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete quotation ${quote.number}?`)) return;
    await removeRecord("quotations", quote.id);
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Sales"
        title="Quotations"
        description="Send quotations and record the customer's answer. Accepting a quotation creates its invoice automatically."
      >
        {toInvoice.length > 0 ? (
          <button
            type="button"
            onClick={convertAll}
            disabled={busy}
            className="neo-btn px-5 py-3 text-sm font-semibold"
          >
            <FilePlus2 className="h-4 w-4" /> Invoice accepted ({toInvoice.length})
          </button>
        ) : null}
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New quotation
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open value" value={formatEUR(stats.openValue)} hint="Sent and accepted quotations" tone="accent" />
        <Stat label="Accepted" value={accepted.length} hint="Ready to invoice" tone="ok" />
        <Stat label="Sent" value={stats.sent} hint="Waiting for the customer" tone="neutral" />
        <Stat label="Invoiced" value={stats.invoiced} hint="Converted to an invoice" tone="warn" />
      </div>

      <Section
        title="Quotation history"
        description="Newest first. Statuses follow the customer's answer."
        action={
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                  filter === item.value ? "neo-inset text-[color:var(--neo-accent)]" : "text-[color:var(--neo-ink-soft)] hover:bg-white/50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No quotations here"
            description="Create a quotation from your sales items and send it to the customer."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New quotation
              </button>
            }
          />
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((quote) => {
              const totals = quoteTotals(quote);
              return (
                <li key={quote.id} className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-white/40">
                  <span className="w-24 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{quote.number}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{quote.contactName}</p>
                    <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                      {quote.description || `${(quote.lines || []).length} lines`} · {formatDate(quote.date, "short")}
                      {quote.validUntil ? ` · valid until ${formatDate(quote.validUntil, "short")}` : ""}
                    </p>
                  </div>
                  <Badge tone={QUOTE_STATUS_TONES[quote.status] || "neutral"}>{QUOTE_STATUSES[quote.status] || quote.status}</Badge>
                  <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.total, 2)}</span>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {quote.status === "draft" ? (
                      <button type="button" onClick={() => setStatus(quote, "sent")} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
                        Send
                      </button>
                    ) : null}
                    {quote.status === "sent" ? (
                      <>
                        <button type="button" onClick={() => convert(quote)} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatus(quote, "rejected")}
                          className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                        >
                          Reject
                        </button>
                      </>
                    ) : null}
                    {quote.status === "accepted" ? (
                      <button
                        type="button"
                        onClick={() => convert(quote)}
                        className="neo-btn neo-btn-accent px-3 py-1.5 text-[11px] font-semibold"
                      >
                        To invoice
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setEditing(quote)}
                      className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                    >
                      Edit
                    </button>
                    <button type="button" onClick={() => removeQuote(quote)} className="neo-btn h-8 w-8" aria-label="Delete quotation">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <QuoteDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <QuoteDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
    </div>
  );
}