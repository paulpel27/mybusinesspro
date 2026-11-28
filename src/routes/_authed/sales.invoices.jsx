import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, BellRing, Download, FileText, Plus, Printer, Trash2, Upload } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import InvoiceDialog from "@/components/accounting/InvoiceDialog";
import ReminderDialog from "@/components/sales/ReminderDialog";
import InvoiceDocument from "@/components/sales/InvoiceDocument";
import ImportInvoicesDialog from "@/components/sales/ImportInvoicesDialog";
import SelectionBar from "@/components/neo/SelectionBar";
import useSelection from "@/hooks/useSelection";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR } from "@/lib/format";
import { buildInvoiceEntries, documentTotals, invoiceLines, isOutstanding, todayIso } from "@/lib/accounting";
import { nextCreditNumber, remindersDue } from "@/lib/sales";
import { downloadInvoicePdf } from "@/lib/invoicePdf";

export const Route = createFileRoute("/_authed/sales/invoices")({ component: SalesInvoicesPage });

const FILTERS = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "open", label: "Open" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "credit", label: "Credit notes" },
];

function statusTone(invoice) {
  if (invoice.creditOf) return "danger";
  if (invoice.status === "paid") return "ok";
  if (invoice.status === "draft") return "neutral";
  if (invoice.status === "credited") return "danger";
  return "warn";
}

function statusLabel(invoice) {
  if (invoice.creditOf) return "Credit note";
  if (invoice.status === "paid") return "Paid";
  if (invoice.status === "draft") return "Draft";
  if (invoice.status === "credited") return "Credited";
  return "Open";
}

function SalesInvoicesPage() {
  const { ledgerInvoices, ledgerEntries, ready, save, removeRecord, logActivity, settings } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [reminding, setReminding] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const { selected, isSelected, toggle, clear, selectAll } = useSelection();
  const today = todayIso();

  if (!ready) return <Loading />;

  const sales = ledgerInvoices.filter((invoice) => invoice.type === "sales");
  const open = sales.filter(isOutstanding);
  const overdue = open.filter((invoice) => invoice.dueDate && invoice.dueDate < today);
  const drafts = sales.filter((invoice) => invoice.status === "draft");
  const paidThisYear = sales.filter((invoice) => invoice.status === "paid" && String(invoice.date).slice(0, 4) === today.slice(0, 4));

  const outstandingTotal = open.reduce((sum, invoice) => sum + documentTotals(invoice).total, 0);
  const overdueTotal = overdue.reduce((sum, invoice) => sum + documentTotals(invoice).total, 0);
  const dueReminders = remindersDue(sales, today);

  const filtered = sales.filter((invoice) => {
    if (filter === "all") return true;
    if (filter === "draft") return invoice.status === "draft";
    if (filter === "open") return isOutstanding(invoice);
    if (filter === "overdue") return isOutstanding(invoice) && invoice.dueDate && invoice.dueDate < today;
    if (filter === "paid") return invoice.status === "paid";
    return Boolean(invoice.creditOf) || invoice.status === "credited";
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
    await logActivity(`Invoice ${saved.number} marked as paid`, "sales");
  };

  const creditNote = async (invoice) => {
    if (typeof window !== "undefined" && !window.confirm(`Create a credit note for invoice ${invoice.number}?`)) return;
    const credit = await save("ledgerInvoices", {
      type: "sales",
      number: nextCreditNumber(ledgerInvoices),
      contactName: invoice.contactName,
      description: `Credit note for ${invoice.number}`,
      date: today,
      paymentTermDays: 0,
      dueDate: today,
      status: "credited",
      creditOf: invoice.id,
      notes: "",
      lines: invoiceLines(invoice),
      netAmount: documentTotals(invoice).net,
    });
    const updated = await save("ledgerInvoices", { ...invoice, status: "credited", creditedBy: credit.id });
    await repost(updated);
    await repost(credit);
    await logActivity(`Credit note ${credit.number} issued for invoice ${invoice.number}`, "sales");
  };

  const recordReminder = async (invoice, reminder) => {
    const saved = await save("ledgerInvoices", {
      ...invoice,
      reminders: [
        ...(invoice.reminders || []),
        { date: today, level: reminder.level, fee: reminder.fee, note: `${reminder.label} sent` },
      ],
    });
    await logActivity(`Reminder ${reminder.level} sent for invoice ${saved.number} to ${saved.contactName}`, "sales");
  };

  const sendAllReminders = async () => {
    setBusy(true);
    try {
      for (const row of dueReminders) {
        await recordReminder(row.invoice, row.reminder);
      }
      await logActivity(`${dueReminders.length} overdue reminder(s) sent`, "sales");
    } finally {
      setBusy(false);
    }
  };

  const removeInvoice = async (invoice) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete invoice ${invoice.number}? Its ledger entries are removed too.`)) return;
    for (const entry of ledgerEntries.filter((item) => item.sourceId === invoice.id)) {
      await removeRecord("ledgerEntries", entry.id);
    }
    await removeRecord("ledgerInvoices", invoice.id);
  };

  const selectedOpen = sales.filter((invoice) => selected.includes(invoice.id) && isOutstanding(invoice));

  const bulkMarkPaid = async () => {
    if (!selectedOpen.length) return;
    setBusy(true);
    try {
      for (const invoice of selectedOpen) {
        const saved = await save("ledgerInvoices", { ...invoice, status: "paid", paidDate: today });
        await repost(saved);
      }
      await logActivity(`${selectedOpen.length} invoice${selectedOpen.length === 1 ? "" : "s"} marked as paid`, "sales");
      clear();
    } finally {
      setBusy(false);
    }
  };

  const bulkDelete = async () => {
    const targets = sales.filter((invoice) => selected.includes(invoice.id));
    if (!targets.length) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete ${targets.length} invoice${targets.length === 1 ? "" : "s"}? Their ledger entries are removed too.`)
    )
      return;
    setBusy(true);
    try {
      for (const invoice of targets) {
        for (const entry of ledgerEntries.filter((item) => item.sourceId === invoice.id)) {
          await removeRecord("ledgerEntries", entry.id);
        }
        await removeRecord("ledgerInvoices", invoice.id);
      }
      await logActivity(`${targets.length} invoice${targets.length === 1 ? "" : "s"} deleted`, "sales");
      clear();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Sales"
        title="Sales invoices"
        description="Draft, send, remind and credit invoices. Sending an invoice books it in the ledger."
      >
        <button type="button" onClick={() => setImportOpen(true)} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Upload className="h-4 w-4" /> Import CSV
        </button>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New invoice
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Outstanding" value={formatEUR(outstandingTotal)} hint={`${open.length} open invoices`} tone="accent" />
        <Stat label="Overdue" value={formatEUR(overdueTotal)} hint={`${overdue.length} past the due date`} tone={overdue.length ? "danger" : "ok"} />
        <Stat label="Drafts" value={drafts.length} hint="Not booked yet" tone="neutral" />
        <Stat label="Paid this year" value={formatEUR(paidThisYear.reduce((sum, invoice) => sum + documentTotals(invoice).total, 0))} hint={`${paidThisYear.length} invoices`} tone="ok" />
      </div>

      {dueReminders.length > 0 ? (
        <Section
          title="Reminders due"
          description="Overdue invoices that reached the next reminder step. Sending records the reminder and its fee on the invoice."
          action={
            <button
              type="button"
              onClick={sendAllReminders}
              disabled={busy}
              className="neo-btn neo-btn-accent px-4 py-2 text-xs font-semibold"
            >
              <BellRing className="h-3.5 w-3.5" /> Send all ({dueReminders.length})
            </button>
          }
        >
          <ul className="space-y-1.5">
            {dueReminders.map(({ invoice, reminder }) => (
              <li key={invoice.id} className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-2">
                <span className="w-24 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{invoice.number}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{invoice.contactName}</p>
                  <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                    {reminder.label} · {reminder.daysOverdue} days overdue · fee {formatEUR(reminder.fee, 2)}
                  </p>
                </div>
                <Badge tone="warn">{formatEUR(documentTotals(invoice).total, 2)}</Badge>
                <button
                  type="button"
                  onClick={() => recordReminder(invoice, reminder)}
                  disabled={busy}
                  className="neo-btn px-3 py-1.5 text-[11px] font-semibold"
                >
                  Send reminder
                </button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section
        title="Invoice register"
        description="Newest first. Use the document button to preview and download a PDF."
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
        <SelectionBar
          count={selected.length}
          total={filtered.length}
          onSelectAll={() => selectAll(filtered.map((invoice) => invoice.id))}
          onClear={clear}
        >
          {selectedOpen.length ? (
            <button type="button" onClick={bulkMarkPaid} disabled={busy} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
              Mark {selectedOpen.length} paid
            </button>
          ) : null}
          <button
            type="button"
            onClick={bulkDelete}
            disabled={busy}
            className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-danger)]"
          >
            <Trash2 className="h-3 w-3" /> Delete
          </button>
        </SelectionBar>

        {filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No invoices in this list"
            description="Create an invoice, or turn an accepted quotation into one."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New invoice
              </button>
            }
          />
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((invoice) => {
              const totals = documentTotals(invoice);
              const days = invoice.dueDate ? Math.floor((new Date(`${today}T00:00:00Z`) - new Date(`${invoice.dueDate}T00:00:00Z`)) / 86400000) : 0;
              const reminders = (invoice.reminders || []).length;
              return (
                <li key={invoice.id} className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-white/40">
                  <label className="grid h-8 w-8 shrink-0 place-items-center">
                    <input
                      type="checkbox"
                      checked={isSelected(invoice.id)}
                      onChange={() => toggle(invoice.id)}
                      aria-label={`Select invoice ${invoice.number}`}
                      className="h-4 w-4 rounded accent-[#4c63d2]"
                    />
                  </label>
                  <span className="w-24 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{invoice.number}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{invoice.contactName}</p>
                    <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                      {formatDate(invoice.date, "short")}
                      {invoice.dueDate ? ` · due ${formatDate(invoice.dueDate, "short")}` : ""}
                      {invoice.status === "paid" && invoice.paidDate ? ` · paid ${formatDate(invoice.paidDate, "short")}` : ""}
                      {reminders ? ` · ${reminders} reminder${reminders === 1 ? "" : "s"}` : ""}
                    </p>
                  </div>
                  {isOutstanding(invoice) && days > 0 ? <Badge tone="danger">{days}d</Badge> : null}
                  <Badge tone={statusTone(invoice)}>{statusLabel(invoice)}</Badge>
                  <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.total, 2)}</span>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <button type="button" onClick={() => setViewing(invoice)} className="neo-btn h-8 w-8" aria-label="Open document">
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadInvoicePdf(invoice, settings || {})}
                      className="neo-btn h-8 w-8"
                      aria-label="Download PDF"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    {isOutstanding(invoice) && days > 0 ? (
                      <button type="button" onClick={() => setReminding(invoice)} className="neo-btn h-8 w-8" aria-label="Send reminder">
                        <Bell className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    {isOutstanding(invoice) ? (
                      <button type="button" onClick={() => markPaid(invoice)} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
                        Mark paid
                      </button>
                    ) : null}
                    {isOutstanding(invoice) && !invoice.creditOf ? (
                      <button
                        type="button"
                        onClick={() => creditNote(invoice)}
                        className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                      >
                        Credit
                      </button>
                    ) : null}
                    {!invoice.creditOf && invoice.status !== "credited" ? (
                      <button
                        type="button"
                        onClick={() => setEditing(invoice)}
                        className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                      >
                        Edit
                      </button>
                    ) : null}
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
      <ImportInvoicesDialog open={importOpen} onOpenChange={setImportOpen} type="sales" />
      <InvoiceDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
      <ReminderDialog open={Boolean(reminding)} onOpenChange={(value) => setReminding(value ? reminding : null)} invoice={reminding} />
      <InvoiceDocument open={Boolean(viewing)} onOpenChange={(value) => setViewing(value ? viewing : null)} invoice={viewing} />
    </div>
  );
}