import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FileText, Plus, Trash2, Upload } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import InvoiceDialog from "@/components/accounting/InvoiceDialog";
import ImportInvoicesDialog from "@/components/sales/ImportInvoicesDialog";
import DateRangeFilter from "@/components/filters/DateRangeFilter";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR } from "@/lib/format";
import { agingBuckets, buildInvoiceEntries, daysOverdue, documentTotals, isOutstanding, todayIso } from "@/lib/accounting";
import { inPeriodRange } from "@/lib/periodFilter";

export const Route = createFileRoute("/_authed/accounting/invoices")({ component: PurchaseInvoicesPage });

const FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
];

function PurchaseInvoicesPage() {
  const { ledgerInvoices, ledgerEntries, ready, save, removeRecord, logActivity } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");
  const [range, setRange] = useState({ from: "", to: "" });

  if (!ready) return <Loading />;

  const today = todayIso();
  const purchases = ledgerInvoices.filter((invoice) => invoice.type === "purchase");
  const open = purchases.filter(isOutstanding);
  const overdue = open.filter((invoice) => invoice.dueDate && invoice.dueDate < today);
  const aging = agingBuckets(purchases, today);
  const paidThisYear = purchases.filter((invoice) => invoice.status === "paid" && String(invoice.date).slice(0, 4) === today.slice(0, 4));

  const filtered = purchases.filter((invoice) => {
    if (!inPeriodRange(invoice.date, range.from, range.to)) return false;
    if (filter === "all") return true;
    if (filter === "open") return isOutstanding(invoice);
    if (filter === "overdue") return isOutstanding(invoice) && invoice.dueDate && invoice.dueDate < today;
    return invoice.status === "paid";
  });

  const repost = async (invoice) => {
    for (const entry of ledgerEntries.filter((item) => item.sourceId === invoice.id)) {
      await removeRecord("ledgerEntries", entry.id);
    }
    for (const entry of buildInvoiceEntries(invoice)) {
      await save("ledgerEntries", entry);
    }
  };

  const markPaid = async (invoice) => {
    const saved = await save("ledgerInvoices", { ...invoice, status: "paid", paidDate: today });
    await repost(saved);
    await logActivity(`Purchase invoice ${saved.number} marked as paid`, "ledger");
  };

  const removeInvoice = async (invoice) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete invoice ${invoice.number}? Its ledger entries are removed too.`)) return;
    for (const entry of ledgerEntries.filter((item) => item.sourceId === invoice.id)) {
      await removeRecord("ledgerEntries", entry.id);
    }
    await removeRecord("ledgerInvoices", invoice.id);
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Accounting"
        title="Purchase invoices"
        description="Supplier invoices, booked to creditors with their VAT. Marking one paid books the bank payment."
      >
        <button type="button" onClick={() => setImportOpen(true)} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Upload className="h-4 w-4" /> Import CSV
        </button>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New purchase invoice
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open payables" value={formatEUR(aging.total)} hint={`${open.length} unpaid invoices`} tone="warn" />
        <Stat label="Overdue" value={formatEUR(aging.overdue)} hint={`${overdue.length} past the due date`} tone={overdue.length ? "danger" : "ok"} />
        <Stat label="Paid this year" value={formatEUR(paidThisYear.reduce((sum, invoice) => sum + documentTotals(invoice).total, 0))} hint={`${paidThisYear.length} invoices`} tone="ok" />
        <Stat label="Suppliers" value={new Set(purchases.map((invoice) => invoice.contactName)).size} hint="In the register" tone="accent" />
      </div>

      <Section title="Payables aging" description="Outstanding supplier invoices by age.">
        <div className="grid gap-2 sm:grid-cols-4">
          {[
            { label: "Current", value: aging.current },
            { label: "1–30 days", value: aging.d30 },
            { label: "31–60 days", value: aging.d60 },
            { label: "Over 60 days", value: aging.older },
          ].map((row) => (
            <div key={row.label} className="rounded-xl neo-inset-sm p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--neo-ink-soft)]">{row.label}</p>
              <p className={`mt-1 text-sm font-semibold tnum ${row.label === "Over 60 days" && row.value ? "text-[color:var(--neo-danger)]" : "text-[color:var(--neo-ink)]"}`}>
                {formatEUR(row.value)}
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Supplier invoices"
        description="Newest first."
        action={
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <DateRangeFilter from={range.from} to={range.to} onChange={setRange} />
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
          </div>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No purchase invoices"
            description="Book a supplier invoice to keep the payables up to date."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New purchase invoice
              </button>
            }
          />
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((invoice) => {
              const days = daysOverdue(invoice, today);
              const openInvoice = isOutstanding(invoice);
              return (
                <li key={invoice.id} className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-white/40">
                  <span className="w-24 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{invoice.number}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{invoice.contactName}</p>
                    <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                      {formatDate(invoice.date, "short")}
                      {invoice.dueDate ? ` · due ${formatDate(invoice.dueDate, "short")}` : ""}
                    </p>
                  </div>
                  {openInvoice && days > 0 ? <Badge tone="danger">{days}d overdue</Badge> : null}
                  <Badge tone={openInvoice ? "warn" : "ok"}>{openInvoice ? "Open" : "Paid"}</Badge>
                  <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(documentTotals(invoice).total, 2)}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {openInvoice ? (
                      <button type="button" onClick={() => markPaid(invoice)} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
                        Mark paid
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setEditing(invoice)}
                      className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                    >
                      Edit
                    </button>
                    <button type="button" onClick={() => removeInvoice(invoice)} className="neo-btn h-8 w-8" aria-label="Delete invoice">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <InvoiceDialog open={dialogOpen} onOpenChange={setDialogOpen} type="purchase" />
      <ImportInvoicesDialog open={importOpen} onOpenChange={setImportOpen} type="purchase" />
      <InvoiceDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
    </div>
  );
}