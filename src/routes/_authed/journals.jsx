import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, ChevronDown, Download } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Surface from "@/components/neo/Surface";
import Badge from "@/components/neo/Badge";
import Stat from "@/components/neo/Stat";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, formatMonth } from "@/lib/format";

export const Route = createFileRoute("/_authed/journals")({ component: JournalsPage });

function JournalsPage() {
  const { journals, ready } = useData();
  const [expandedId, setExpandedId] = useState(null);
  const openId = expandedId === null ? journals[0]?.id ?? null : expandedId === "none" ? null : expandedId;

  const totalDebit = journals.reduce((sum, entry) => sum + (entry.debit || 0), 0);
  const totalCredit = journals.reduce((sum, entry) => sum + (entry.credit || 0), 0);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.01;

  const exportCsv = () => {
    const rows = [["Date", "Period", "Reference", "Account", "Account name", "Debit", "Credit", "Source"]];
    journals.forEach((entry) => {
      entry.lines.forEach((line) => {
        rows.push([entry.date, entry.period, entry.reference, line.account, line.accountName, line.debit, line.credit, entry.source]);
      });
    });
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mybusinesspro-wage-journal.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!ready) return <Loading />;

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader eyebrow="Administration" title="Wage journal" description="Every approved payroll run and reimbursement posted to the general ledger.">
        <button type="button" onClick={exportCsv} disabled={!journals.length} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Journal entries" value={journals.length} hint="Posted automatically" icon={BookOpen} tone="neutral" />
        <Stat label="Total debit" value={formatEUR(totalDebit)} hint="Wage and premium costs" />
        <Stat label="In balance" value={balanced ? "Yes" : "No"} hint={balanced ? "Debit equals credit" : "Check the entries"} tone={balanced ? "ok" : "danger"} />
      </div>

      {journals.length === 0 ? (
        <Section>
          <EmptyState
            icon={BookOpen}
            title="No journal entries yet"
            description="Approve a payroll run or reimburse an expense claim and the entry appears here automatically."
          />
        </Section>
      ) : (
        <div className="space-y-4">
          {journals.map((entry) => {
            const isOpen = entry.id === openId;
            return (
              <Surface key={entry.id} className="p-5 sm:p-6">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? "none" : entry.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                >
                  <div className="min-w-0">
                    <p className="font-heading text-sm font-semibold text-[color:var(--neo-ink)]">{entry.reference}</p>
                    <p className="mt-0.5 text-[11px] text-[color:var(--neo-ink-soft)]">
                      {formatDate(entry.date)} · {formatMonth(entry.period)} · {entry.lines.length} lines
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(entry.debit, 2)}</p>
                      <p className="text-[10px] uppercase tracking-wide text-[color:var(--neo-ink-soft)]">total debit</p>
                    </div>
                    <Badge tone={entry.source === "payroll" ? "accent" : "ok"}>{entry.source}</Badge>
                    <ChevronDown className={`h-4 w-4 text-[color:var(--neo-ink-soft)] transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </div>
                </button>

                {isOpen ? (
                  <div className="mt-4 overflow-x-auto neo-scroll">
                    <table className="w-full min-w-[520px] text-sm">
                      <thead>
                        <tr className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--neo-ink-soft)]">
                          <th className="pb-2 text-left font-semibold">Account</th>
                          <th className="pb-2 text-right font-semibold">Debit</th>
                          <th className="pb-2 text-right font-semibold">Credit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entry.lines.map((line) => (
                          <tr key={`${entry.id}-${line.account}-${line.accountName}`} className="border-t border-white/60">
                            <td className="py-2 text-[color:var(--neo-ink)]">
                              <span className="mr-2 text-[11px] text-[color:var(--neo-ink-soft)]">{line.account}</span>
                              {line.accountName}
                            </td>
                            <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{line.debit ? formatEUR(line.debit, 2) : "—"}</td>
                            <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{line.credit ? formatEUR(line.credit, 2) : "—"}</td>
                          </tr>
                        ))}
                        <tr className="border-t border-white/60 font-semibold">
                          <td className="py-2 text-[color:var(--neo-ink)]">Total</td>
                          <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(entry.debit, 2)}</td>
                          <td className="py-2 text-right tnum text-[color:var(--neo-ink)]">{formatEUR(entry.credit, 2)}</td>
                        </tr>
                      </tbody>
                    </table>
                    {entry.description ? <p className="mt-3 text-[11px] text-[color:var(--neo-ink-soft)]">{entry.description}</p> : null}
                  </div>
                ) : null}
              </Surface>
            );
          })}
        </div>
      )}
    </div>
  );
}