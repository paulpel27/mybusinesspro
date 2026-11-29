import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Book, ChevronDown, Plus, Trash2, Upload } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import EntryDialog from "@/components/accounting/EntryDialog";
import ImportEntriesDialog from "@/components/accounting/ImportEntriesDialog";
import DateRangeFilter from "@/components/filters/DateRangeFilter";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatNumber } from "@/lib/format";
import { JOURNALS, accountLabel, buildPayrollEntry } from "@/lib/accounting";
import { inPeriodRange } from "@/lib/periodFilter";

export const Route = createFileRoute("/_authed/accounting/entries")({ component: JournalEntriesPage });

const FILTERS = [
  { value: "all", label: "All" },
  ...Object.entries(JOURNALS).map(([value, label]) => ({ value, label })),
];

function JournalEntriesPage() {
  const { ledgerEntries, ledgerAccounts, journals, ready, save, removeRecord, logActivity } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");
  const [range, setRange] = useState({ from: "", to: "" });
  const [expanded, setExpanded] = useState(null);

  if (!ready) return <Loading />;

  const postedIds = new Set(ledgerEntries.map((entry) => entry.sourceId).filter(Boolean));
  const filtered = ledgerEntries.filter(
    (entry) => (filter === "all" || entry.journal === filter) && inPeriodRange(entry.date, range.from, range.to)
  );
  const totalDebit = ledgerEntries.reduce((sum, entry) => sum + (entry.debit || 0), 0);
  const payrollPosted = journals.filter((journal) => postedIds.has(journal.id)).length;

  const postPayroll = async (journal) => {
    const entry = buildPayrollEntry(journal);
    if (!entry.balanced) {
      if (typeof window !== "undefined") window.alert("This wage journal is not balanced and cannot be posted to the ledger.");
      return;
    }
    await save("ledgerEntries", entry);
    await logActivity(`Wage journal ${journal.reference} posted to the accounting ledger`, "ledger");
  };

  const unpostPayroll = async (journal) => {
    await removeRecord("ledgerEntries", `led-${journal.id}`);
    await logActivity(`Wage journal ${journal.reference} removed from the accounting ledger`, "ledger");
  };

  const deleteEntry = async (entry) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete the entry “${entry.description}”?`)) return;
    await removeRecord("ledgerEntries", entry.id);
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Accounting"
        title="Journal entries"
        description="Every posting in the ledger. Enter net amounts: VAT is split off automatically."
      >
        <button type="button" onClick={() => setImportOpen(true)} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Upload className="h-4 w-4" /> Import CSV
        </button>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New entry
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Entries" value={formatNumber(ledgerEntries.length, 0)} hint="Posted to the general ledger" tone="accent" />
        <Stat label="Total booked" value={formatEUR(totalDebit)} hint="Sum of all debit amounts" tone="neutral" />
        <Stat
          label="Payroll posted"
          value={`${payrollPosted} / ${journals.length}`}
          hint="Wage journals in the ledger"
          tone={payrollPosted === journals.length ? "ok" : "warn"}
        />
      </div>

      <Section title="Payroll to the ledger" description="Post the wage journal of a payroll run as a balanced ledger entry.">
        {journals.length === 0 ? (
          <p className="text-xs text-[color:var(--neo-ink-soft)]">No wage journals yet. Approve a payroll run to create one.</p>
        ) : (
          <ul className="space-y-2">
            {journals.map((journal) => {
              const posted = postedIds.has(journal.id);
              return (
                <li key={journal.id} className="flex flex-wrap items-center gap-3 rounded-xl neo-inset-sm p-3">
                  <span className="w-16 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{formatDate(journal.date, "short")}</span>
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[color:var(--neo-ink)]">{journal.reference}</span>
                  <span className="text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(journal.debit)}</span>
                  <Badge tone={posted ? "ok" : "warn"}>{posted ? "In ledger" : "Not posted"}</Badge>
                  <button
                    type="button"
                    onClick={() => (posted ? unpostPayroll(journal) : postPayroll(journal))}
                    className="neo-btn px-3 py-1.5 text-[11px] font-semibold"
                  >
                    {posted ? "Remove" : "Post"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section
        title="Ledger"
        description="Newest first. Open an entry to see its lines."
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
            icon={Book}
            title="No entries in this journal"
            description="Book a journal entry, an invoice or a wage journal to fill the ledger."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New entry
              </button>
            }
          />
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((entry) => {
              const open = expanded === entry.id;
              const editable = entry.sourceType === "manual" || !entry.sourceType;
              return (
                <li key={entry.id} className="rounded-2xl px-2 py-2 transition-colors hover:bg-white/40">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="w-16 shrink-0 text-[11px] tnum text-[color:var(--neo-ink-soft)]">{formatDate(entry.date, "short")}</span>
                    <Badge tone={entry.journal === "payroll" ? "accent" : entry.journal === "sales" ? "ok" : "neutral"}>
                      {JOURNALS[entry.journal] || "Memoriaal"}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{entry.reference || entry.description}</p>
                      <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                        {entry.reference ? entry.description : `${(entry.lines || []).length} lines`}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(entry.debit, 2)}</span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setExpanded(open ? null : entry.id)}
                        className="neo-btn h-8 w-8"
                        aria-label={open ? "Hide lines" : "Show lines"}
                      >
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
                      </button>
                      {editable ? (
                        <button
                          type="button"
                          onClick={() => setEditing(entry)}
                          className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                        >
                          Edit
                        </button>
                      ) : null}
                      {editable ? (
                        <button type="button" onClick={() => deleteEntry(entry)} className="neo-btn h-8 w-8" aria-label="Delete entry">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-[color:var(--neo-ink-soft)]">from {entry.sourceType === "payroll" ? "payroll" : "invoice"}</span>
                      )}
                    </div>
                  </div>

                  {open ? (
                    <div className="mt-2 overflow-x-auto neo-scroll rounded-xl neo-inset-sm p-3">
                      <table className="w-full min-w-[420px] text-xs">
                        <thead>
                          <tr className="text-[10px] uppercase tracking-[0.1em] text-[color:var(--neo-ink-soft)]">
                            <th className="pb-1.5 text-left font-semibold">Account</th>
                            <th className="pb-1.5 text-left font-semibold">Description</th>
                            <th className="pb-1.5 text-right font-semibold">Debit</th>
                            <th className="pb-1.5 text-right font-semibold">Credit</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(entry.lines || []).map((line, index) => (
                            <tr key={index} className="border-t border-white/50">
                              <td className="py-1.5 pr-3 text-[color:var(--neo-ink)]">{accountLabel(ledgerAccounts, line.account)}</td>
                              <td className="py-1.5 pr-3 text-[color:var(--neo-ink-soft)]">{line.description || "—"}</td>
                              <td className="py-1.5 text-right tnum text-[color:var(--neo-ink)]">{line.debit ? formatEUR(line.debit, 2) : ""}</td>
                              <td className="py-1.5 text-right tnum text-[color:var(--neo-ink)]">{line.credit ? formatEUR(line.credit, 2) : ""}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t border-white/70 text-[11px] font-semibold">
                            <td className="pt-1.5" colSpan={2}>
                              Total
                            </td>
                            <td className="pt-1.5 text-right tnum">{formatEUR(entry.debit, 2)}</td>
                            <td className="pt-1.5 text-right tnum">{formatEUR(entry.credit, 2)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <EntryDialog open={dialogOpen} onOpenChange={setDialogOpen} accounts={ledgerAccounts} />
      <ImportEntriesDialog open={importOpen} onOpenChange={setImportOpen} />
      <EntryDialog
        open={Boolean(editing)}
        onOpenChange={(value) => setEditing(value ? editing : null)}
        record={editing}
        accounts={ledgerAccounts}
      />
    </div>
  );
}