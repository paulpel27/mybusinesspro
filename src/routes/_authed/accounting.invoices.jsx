import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FileText, Plus, Trash2 } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import InvoiceDialog from "@/components/accounting/InvoiceDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR } from "@/lib/format";
import { agingBuckets, buildInvoiceEntries, daysOverdue, invoiceTotal, todayIso } from "@/lib/accounting";

export const Route = createFileRoute("/_authed/accounting/invoices")({ component: InvoicesPage });

const FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "sales", label: "Sales" },
  { value: "purchase", label: "Purchase" },
  { value: "paid", label: "Paid" },
];

function AgingRow({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-[color:var(--neo-ink-soft)]">{label}</span>
      <span className={`font-semibold tnum ${tone}`}>{formatEUR(value)}</span>
    </div>
  );
}

function InvoicesPage() {
  const { ledgerInvoices, ledgerEntries, ready, save, removeRecord, logActivity } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");

  if (!ready) return <Loading />;

  const today = todayIso();
  const sales = ledgerInvoices.filter((invoice) => invoice.type === "sales");
  const purchases = ledgerInvoices.filter((invoice) => invoice.type === "purchase");
  const receivable = agingBuckets(sales, today);
  const payable = agingBuckets(purchases, today);
  const filtered = ledgerInvoices.filter((invoice) => {
    if (filter === "all") return true;
    if (filter === "open") return invoice.status !== "paid";
    if (filter === "paid") return invoice.status === "paid";
    return invoice.type === filter;
  });

  const repost = async (invoice) => {
    const existing = ledgerEntries.filter((entry) => entry.sourceId === invoice.id);
    for (const entry of existing) {
      await removeRecord("ledgerEntries", entry.id);
    }
    for (const entry of buildInvoiceEntries(invoice)) {
      await save("ledgerEntries", entry);
    }
  };

  const markPaid = async (invoice) => {
    const saved = await save("ledgerInvoices", { ...invoice, status: "paid", paidDate: today });
    await repost(saved);
    await logActivity(`Invoice ${saved.number} marked as paid`, "ledger");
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
        title="Invoices"
        description="Sales and purchase invoices, posted to debtors and creditors with their VAT."
      >
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New invoice
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Open receivables" value={formatEUR(receivable.total)} hint={`${sales.filter((invoice) => invoice.status !== "paid").length} unpaid invoices`} tone="accent" />
        <Stat label="Overdue receivables" value={formatEUR(receivable.overdue)} hint="Past the due date" tone={receivable.overdue ? "danger" : "ok"} />
        <Stat label="Open payables" value={formatEUR(payable.total)} hint={`${purchases.filter((invoice) => invoice.status !== "paid").length} unpaid invoices`} tone="warn" />
        <Stat label="Overdue payables" value={formatEUR(payable.overdue)} hint="Past the due date" tone={payable.overdue ? "danger" : "ok"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Receivables aging" description="Outstanding sales invoices by age.">
          <div className="space-y-2">
            <AgingRow label="Current" value={receivable.current} />
            <AgingRow label="1–30 days" value={receivable.d30} />
            <AgingRow label="31–60 days" value={receivable.d60} />
            <AgingRow label="Over 60 days" value={receivable.older} tone="text-[color:var(--neo-danger)]" />
            <div className="border-t border-white/60 pt-2">
              <AgingRow label="Total open" value={receivable.total} tone="text-[color:var(--neo-ink)]" />
            </div>
          </div>
        </Section>
        <Section title="Payables aging" description="Outstanding purchase invoices by age.">
          <div className="space-y-2">
            <AgingRow label="Current" value={payable.current} />
            <AgingRow label="1–30 days" value={payable.d30} />
            <AgingRow label="31–60 days" value={payable.d60} />
            <AgingRow label="Over 60 days" value={payable.older} tone="text-[color:var(--neo-danger)]" />
            <div className="border-t border-white/60 pt-2">
              <AgingRow label="Total open" value={payable.total} tone="text-[color:var(--neo-ink)]" />
            </div>
          </div>
        </Section>
      </div>

      <Section
        title="All invoices"
        description="Newest first. Marking an invoice paid books the bank receipt or payment."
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
            icon={FileText}
            title="No invoices here"
            description="Book a sales or purchase invoice to start the receivables and payables."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New invoice
              </button>
            }
          />
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((invoice) => {
              const days = daysOverdue(invoice, today);
              const open = invoice.status !== "paid";
              return (
                <li key={invoice.id} className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-white/40">
                  <Badge tone={invoice.type === "sales" ? "accent" : "neutral"}>{invoice.type === "sales" ? "Sales" : "Purchase"}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">
                      {invoice.number} · {invoice.contactName}
                    </p>
                    <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                      {invoice.description} · {formatDate(invoice.date, "short")}
                      {invoice.dueDate ? ` · due ${formatDate(invoice.dueDate, "short")}` : ""}
                    </p>
                  </div>
                  {open && days > 0 ? <Badge tone="danger">{days}d overdue</Badge> : null}
                  <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(invoiceTotal(invoice), 2)}</span>
                  <Badge tone={open ? "warn" : "ok"}>{open ? "Open" : "Paid"}</Badge>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {open ? (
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

      <InvoiceDialog open={dialogOpen} onOpenChange={setDialogOpen} type="sales" />
      <InvoiceDialog
        open={Boolean(editing)}
        onOpenChange={(value) => setEditing(value ? editing : null)}
        record={editing}
      />
    </div>
  );
}