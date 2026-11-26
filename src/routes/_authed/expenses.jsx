import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, CircleDollarSign, Plus, ReceiptText, X } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge, { STATUS_TONES } from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import ExpenseDialog from "@/components/expenses/ExpenseDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR, fullName, initialsOf } from "@/lib/format";
import { EXPENSE_CATEGORIES, buildExpenseJournal } from "@/lib/payroll";

export const Route = createFileRoute("/_authed/expenses")({ component: ExpensesPage });

const FILTERS = [
  { value: "all", label: "All" },
  { value: "submitted", label: "Submitted" },
  { value: "approved", label: "Approved" },
  { value: "reimbursed", label: "Reimbursed" },
  { value: "rejected", label: "Rejected" },
];

function ExpensesPage() {
  const { expenses, employees, journals, save, logActivity, ready } = useData();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const year = new Date().getFullYear();
  const byId = (id) => employees.find((employee) => employee.id === id);

  const setStatus = async (claim, status) => {
    await save("expenses", { ...claim, status, decidedAt: new Date().toISOString() });
    const employee = byId(claim.employeeId);
    await logActivity(`${status === "approved" ? "Approved" : status === "rejected" ? "Rejected" : "Reimbursed"} claim of ${formatEUR(claim.amount, 2)} for ${fullName(employee)}`, "expense");
  };

  const reimburse = async (claim) => {
    const updated = await save("expenses", { ...claim, status: "reimbursed", decidedAt: new Date().toISOString() });
    const entry = buildExpenseJournal(updated, byId(claim.employeeId));
    if (!journals.some((journal) => journal.id === entry.id)) {
      await save("journals", entry);
      await logActivity(`Expense reimbursement posted to the wage journal`, "journal");
    }
    await logActivity(`Reimbursed ${formatEUR(claim.amount, 2)} to ${fullName(byId(claim.employeeId))}`, "expense");
  };

  const filtered = expenses.filter((claim) => filter === "all" || claim.status === filter);
  const submittedTotal = expenses.filter((claim) => claim.status === "submitted").reduce((sum, claim) => sum + (claim.amount || 0), 0);
  const approvedTotal = expenses.filter((claim) => claim.status === "approved").reduce((sum, claim) => sum + (claim.amount || 0), 0);
  const reimbursedYear = expenses
    .filter((claim) => claim.status === "reimbursed" && String(claim.date).startsWith(String(year)))
    .reduce((sum, claim) => sum + (claim.amount || 0), 0);

  if (!ready) return <Loading />;

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader eyebrow="Payroll" title="Expenses" description="Claims from your team, approved and reimbursed from one place.">
        <button type="button" onClick={() => setOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New claim
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Awaiting approval" value={formatEUR(submittedTotal, 2)} hint={`${expenses.filter((c) => c.status === "submitted").length} claims submitted`} icon={ReceiptText} tone="warn" />
        <Stat label="Ready to reimburse" value={formatEUR(approvedTotal, 2)} hint="Approved, not yet paid out" icon={CircleDollarSign} tone="accent" />
        <Stat label={`Reimbursed ${year}`} value={formatEUR(reimbursedYear, 2)} hint="Posted to the wage journal" tone="ok" />
      </div>

      <Section
        title="Claims"
        description="Newest first."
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
          <EmptyState icon={ReceiptText} title="No claims" description="Nothing matches this filter yet." />
        ) : (
          <ul className="space-y-2">
            {filtered.map((claim) => {
              const employee = byId(claim.employeeId);
              return (
                <li key={claim.id} className="rounded-2xl px-2 py-2 transition-colors hover:bg-white/40">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full neo-inset-sm text-[10px] font-semibold text-[color:var(--neo-ink)]">
                      {initialsOf(employee)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{claim.description}</p>
                      <p className="text-[11px] text-[color:var(--neo-ink-soft)]">
                        {fullName(employee)} · {EXPENSE_CATEGORIES[claim.category]} · {formatDate(claim.date, "short")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(claim.amount, 2)}</p>
                      {claim.vat ? <p className="text-[10px] text-[color:var(--neo-ink-soft)]">VAT {formatEUR(claim.vat, 2)}</p> : null}
                    </div>
                    <Badge tone={STATUS_TONES[claim.status] || "neutral"}>{claim.status}</Badge>
                    <div className="flex gap-1.5">
                      {claim.status === "submitted" ? (
                        <>
                          <button type="button" onClick={() => setStatus(claim, "approved")} className="neo-btn h-8 w-8 text-[#2f9e7a]" aria-label="Approve claim">
                            <Check className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setStatus(claim, "rejected")} className="neo-btn h-8 w-8 text-[color:var(--neo-danger)]" aria-label="Reject claim">
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : null}
                      {claim.status === "approved" ? (
                        <button type="button" onClick={() => reimburse(claim)} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
                          Reimburse
                        </button>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <ExpenseDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}