import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Repeat, Trash2 } from "lucide-react";
import PageHeader from "@/components/neo/PageHeader";
import Section from "@/components/neo/Section";
import Stat from "@/components/neo/Stat";
import Badge from "@/components/neo/Badge";
import EmptyState from "@/components/neo/EmptyState";
import Loading from "@/components/neo/Loading";
import ContractDialog from "@/components/sales/ContractDialog";
import { useData } from "@/lib/DataContext";
import { formatDate, formatEUR } from "@/lib/format";
import { todayIso } from "@/lib/accounting";
import { CONTRACT_FREQUENCIES, advanceDate, contractDue, paymentDueDate, quoteTotals } from "@/lib/sales";
import { formatInvoiceNumber, nextInvoiceNumberFor, resolvePrefix } from "@/lib/invoiceNumbering";

export const Route = createFileRoute("/_authed/sales/contracts")({ component: ContractsPage });

function ContractsPage() {
  const { contracts, ledgerInvoices, ready, save, removeRecord, logActivity, settings, saveSettings } = useData();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const today = todayIso();

  if (!ready) return <Loading />;

  const active = contracts.filter((contract) => contract.active !== false);
  const due = contracts.filter((contract) => contractDue(contract, today));
  const monthlyValue = active.reduce((sum, contract) => {
    const perRun = quoteTotals(contract).total;
    if (contract.frequency === "quarterly") return sum + perRun / 3;
    if (contract.frequency === "yearly") return sum + perRun / 12;
    return sum + perRun;
  }, 0);

  const prepareDue = async () => {
    if (!due.length) return;
    setBusy(true);
    try {
      const prefix = resolvePrefix(settings?.invoiceNumberPrefix);
      let sequence = nextInvoiceNumberFor(settings, ledgerInvoices).sequence;
      const taken = new Set(ledgerInvoices.map((invoice) => String(invoice.number || "")));
      const takeNumber = () => {
        let number = formatInvoiceNumber(prefix, sequence);
        while (taken.has(number)) {
          sequence += 1;
          number = formatInvoiceNumber(prefix, sequence);
        }
        taken.add(number);
        sequence += 1;
        return number;
      };
      let created = 0;
      for (const contract of due) {
        let runDate = contract.nextRunDate;
        let guard = 0;
        while (runDate <= today && guard < 12) {
          await save("ledgerInvoices", {
            type: "sales",
            number: takeNumber(),
            contactName: contract.customerName,
            description: contract.description || "Recurring invoice",
            date: runDate,
            paymentTermDays: contract.paymentTermDays ?? 30,
            dueDate: paymentDueDate(runDate, contract.paymentTermDays ?? 30),
            status: "draft",
            contractId: contract.id,
            notes: "",
            lines: contract.lines,
            netAmount: quoteTotals(contract).net,
          });
          created += 1;
          guard += 1;
          const nextRunDate = advanceDate(runDate, contract.frequency);
          await save("contracts", { ...contract, lastRunDate: runDate, nextRunDate });
          runDate = nextRunDate;
        }
      }
      if (created) await saveSettings({ invoiceNumberNext: sequence });
      await logActivity(`${created} recurring invoice${created === 1 ? "" : "s"} prepared from contracts`, "sales");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (contract) => {
    await save("contracts", { ...contract, active: contract.active === false });
  };

  const removeContract = async (contract) => {
    if (typeof window !== "undefined" && !window.confirm(`Delete the contract for ${contract.customerName}?`)) return;
    await removeRecord("contracts", contract.id);
  };

  return (
    <div className="space-y-6 neo-rise">
      <PageHeader
        eyebrow="Sales"
        title="Contracts"
        description="Recurring invoices per customer. Preparing a run creates a draft invoice you can review and send."
      >
        <button type="button" onClick={prepareDue} disabled={busy || due.length === 0} className="neo-btn px-5 py-3 text-sm font-semibold">
          <Repeat className="h-4 w-4" /> {busy ? "Preparing…" : `Prepare due invoices (${due.length})`}
        </button>
        <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn neo-btn-accent px-5 py-3 text-sm font-semibold">
          <Plus className="h-4 w-4" /> New contract
        </button>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Active contracts" value={active.length} hint={`${contracts.length - active.length} paused`} tone="accent" />
        <Stat label="Recurring value" value={formatEUR(monthlyValue)} hint="Average per month" tone="ok" />
        <Stat label="Due now" value={due.length} hint="Ready to prepare" tone={due.length ? "warn" : "neutral"} />
      </div>

      <Section title="All contracts" description="The next invoice date drives the work list.">
        {contracts.length === 0 ? (
          <EmptyState
            icon={Repeat}
            title="No contracts yet"
            description="Set up a contract for recurring work and let the app prepare the invoices."
            action={
              <button type="button" onClick={() => setDialogOpen(true)} className="neo-btn px-4 py-2 text-xs font-semibold">
                New contract
              </button>
            }
          />
        ) : (
          <ul className="space-y-1.5">
            {contracts.map((contract) => {
              const totals = quoteTotals(contract);
              const isDue = contractDue(contract, today);
              return (
                <li key={contract.id} className="flex flex-wrap items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-white/40">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[color:var(--neo-ink)]">{contract.customerName}</p>
                    <p className="truncate text-[11px] text-[color:var(--neo-ink-soft)]">
                      {contract.description || `${(contract.lines || []).length} lines`} · {CONTRACT_FREQUENCIES[contract.frequency] || contract.frequency}
                      {contract.lastRunDate ? ` · last run ${formatDate(contract.lastRunDate, "short")}` : ""}
                    </p>
                  </div>
                  <Badge tone={contract.active === false ? "neutral" : isDue ? "warn" : "ok"}>
                    {contract.active === false ? "Paused" : isDue ? `due ${formatDate(contract.nextRunDate, "short")}` : `next ${formatDate(contract.nextRunDate, "short")}`}
                  </Badge>
                  <span className="shrink-0 text-xs font-semibold tnum text-[color:var(--neo-ink)]">{formatEUR(totals.total, 2)}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button type="button" onClick={() => toggle(contract)} className="neo-btn px-3 py-1.5 text-[11px] font-semibold">
                      {contract.active === false ? "Resume" : "Pause"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(contract)}
                      className="neo-btn px-3 py-1.5 text-[11px] font-semibold text-[color:var(--neo-ink-soft)]"
                    >
                      Edit
                    </button>
                    <button type="button" onClick={() => removeContract(contract)} className="neo-btn h-8 w-8" aria-label="Delete contract">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <ContractDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      <ContractDialog open={Boolean(editing)} onOpenChange={(value) => setEditing(value ? editing : null)} record={editing} />
    </div>
  );
}